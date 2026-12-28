terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 5.0.0"
    }
  }
  backend "s3" {
    bucket  = "feyz-sari-personal-website-gha-statefiles"
    key     = "personal-website/terraform.tfstate"
    region  = "eu-west-2"
    encrypt = true
  }
}

provider "aws" {
  region = var.aws_region
}

# --- Variables ---
variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "eu-west-2"
}

variable "state_bucket_name" {
  description = "S3 bucket name for Terraform state files"
  type        = string
  default     = "feyz-sari-personal-website-gha-statefiles"
}

variable "bucket_name" {
  description = "S3 bucket name for static website hosting"
  type        = string
}

variable "github_repo" {
  description = "GitHub repository in the form owner/repo"
  type        = string
}

variable "github_branch" {
  description = "GitHub branch allowed to deploy"
  type        = string
  default     = "main"
}

variable "github_oidc_thumbprint" {
  description = "Thumbprint for GitHub OIDC provider"
  type        = string
  default     = "6938fd4d98bab03faadb97b34396831e3780aea1"
}

variable "cloudfront_distribution_id" {
  description = "CloudFront distribution in front of the website bucket; the deploy role may invalidate its cache"
  type        = string
}

data "aws_caller_identity" "current" {}

# --- S3 Bucket for Static Website ---
resource "aws_s3_bucket" "personal_website" {
  bucket = var.bucket_name

  tags = {
    Name        = var.bucket_name
    Environment = "prod"
    Project     = "personal-website"
  }
}

resource "aws_s3_bucket_website_configuration" "personal_website" {
  bucket = aws_s3_bucket.personal_website.id

  index_document {
    suffix = "index.html"
  }

  error_document {
    key = "error.html"
  }
}

resource "aws_s3_bucket_public_access_block" "personal_website" {
  bucket                  = aws_s3_bucket.personal_website.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_policy" "personal_website_public_read" {
  bucket = aws_s3_bucket.personal_website.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadGetObject"
        Effect    = "Allow"
        Principal = "*"
        Action    = ["s3:GetObject"]
        Resource  = "${aws_s3_bucket.personal_website.arn}/*"
      }
    ]
  })
}

# --- GitHub OIDC Provider (existing) ---
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

# --- IAM Role for GitHub Actions (OIDC) ---
# The role is shared with the Pruva website (pruva-teknoloji/web-site) until it moves to its own role.
locals {
  pruva_github_subjects = [
    "repo:pruva-teknoloji@346079654/web-site@1503240846:ref:refs/heads/main",
    "repo:pruva-teknoloji/web-site:ref:refs/heads/main",
  ]
  pruva_bucket_arn          = "arn:aws:s3:::pruva-technology-${data.aws_caller_identity.current.account_id}-eu-central-1-an"
  pruva_cloudfront_dist_arn = "arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/E1LEH4H6YELBSB"
}

resource "aws_iam_role" "personal_website_github_actions" {
  name = "personal-website-github-actions-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = data.aws_iam_openid_connect_provider.github.arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          }
          StringLike = {
            "token.actions.githubusercontent.com:sub" = "repo:${var.github_repo}:ref:refs/heads/${var.github_branch}"
          }
        }
      },
      {
        Sid    = "PruvaWebsiteGitHubActions"
        Effect = "Allow"
        Principal = {
          Federated = data.aws_iam_openid_connect_provider.github.arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
            "token.actions.githubusercontent.com:sub" = local.pruva_github_subjects
          }
        }
      }
    ]
  })
}

resource "aws_iam_role_policy" "personal_website_github_actions_s3" {
  name = "personal-website-github-actions-s3-policy"
  role = aws_iam_role.personal_website_github_actions.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "ListBucket"
        Effect = "Allow"
        Action = ["s3:ListBucket"]
        Resource = [
          aws_s3_bucket.personal_website.arn,
          local.pruva_bucket_arn
        ]
      },
      {
        Sid    = "ObjectAccess"
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject"
        ]
        Resource = [
          "${aws_s3_bucket.personal_website.arn}/*",
          local.pruva_bucket_arn
        ]
      },
      {
        Sid      = "PruvaWebsiteListBucket"
        Effect   = "Allow"
        Action   = ["s3:ListBucket"]
        Resource = [local.pruva_bucket_arn]
      },
      {
        Sid      = "PruvaWebsiteUploadObjects"
        Effect   = "Allow"
        Action   = ["s3:PutObject"]
        Resource = ["${local.pruva_bucket_arn}/*"]
      },
      {
        Sid      = "PruvaWebsiteDeleteObjects"
        Effect   = "Allow"
        Action   = ["s3:DeleteObject"]
        Resource = ["${local.pruva_bucket_arn}/*"]
      },
      {
        Sid      = "PruvaWebsiteCloudFrontInvalidation"
        Effect   = "Allow"
        Action   = ["cloudfront:CreateInvalidation"]
        Resource = [local.pruva_cloudfront_dist_arn]
      }
    ]
  })
}

# Kept separate from the S3 policy so it can be managed independently.
resource "aws_iam_role_policy" "personal_website_github_actions_cloudfront" {
  name = "personal-website-github-actions-cloudfront-policy"
  role = aws_iam_role.personal_website_github_actions.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "InvalidateWebsiteCache"
        Effect = "Allow"
        Action = [
          "cloudfront:CreateInvalidation",
          "cloudfront:GetInvalidation"
        ]
        Resource = "arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/${var.cloudfront_distribution_id}"
      }
    ]
  })
}

# --- S3 Bucket for Terraform State Files ---
# Bucket is created in workflow before Terraform init; reference it here.
data "aws_s3_bucket" "personal_website_statefiles" {
  bucket = var.state_bucket_name
}

# --- Outputs ---
output "personal_website_bucket_name" {
  value = aws_s3_bucket.personal_website.bucket
}

output "personal_website_endpoint" {
  value = aws_s3_bucket_website_configuration.personal_website.website_endpoint
}

output "personal_website_url" {
  value = "http://${aws_s3_bucket_website_configuration.personal_website.website_endpoint}"
}

output "personal_website_github_actions_role_arn" {
  value = aws_iam_role.personal_website_github_actions.arn
}
