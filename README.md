# Personal Website (S3 + GitHub Actions + Terraform)

## Overview
This repository deploys a static website to S3 using GitHub Actions and Terraform. It includes:
- A static site (`index.html`, `error.html`, `assets/`) with no build step
- Terraform to provision the S3 buckets and GitHub OIDC role
- GitHub Actions workflows for provisioning and deployment

For HTTPS and custom-domain setup through CloudFront, see [HTTPS_SETUP.md](HTTPS_SETUP.md).

## Site structure
- `index.html`: all page content (about, impact, experience, principles, projects, skills, writing, contact)
- `error.html`: themed 404 page (S3 error document)
- `assets/js/data.js`: the nodes, groups and links of the 3D skills cluster. It also generates the skills section and the area chips. Edit this file to add or change skills.
- `assets/js/cluster.js`: the Three.js scene (nodes, edges, traffic packets, drag-to-orbit, picking, scroll focus)
- `assets/js/main.js`: theme toggle, detail panel, scroll/section behaviour, lazy-loading of the 3D scene
- `assets/css/style.css`: styles and dark/light themes
- `assets/vendor/three.min.js`: tree-shaken Three.js bundle. Rebuild it with `tools/build-vendor.sh [version]` only when upgrading Three.js (requires Node.js).

Each `<section>` has a `data-focus` attribute that names the cluster group to highlight while the section is in view.

Preview locally with any static server, for example `npx http-server -p 4173 -c-1 .`, then open http://localhost:4173. Opening the file directly does not work because ES modules need HTTP. Avoid port 8080: local AI tools probe it for Ollama/LM Studio endpoints, which shows up as harmless `/api/ps` or `/v1/models` 404s in the server log.

## Prerequisites
- AWS account with permissions to create IAM roles and S3 buckets
- A GitHub repository with Actions enabled

## Terraform variables
Edit [terraform.tfvars](terraform.tfvars) with your values:
- `bucket_name`: S3 bucket for the website
- `github_repo`: in `owner/repo` format
- `github_branch`: branch to allow deploy
- `aws_region`: AWS region

## How to get AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY
1) In AWS Console, go to IAM.
2) Create a dedicated IAM user (e.g., `personal-website-terraform-bootstrap`).
3) Attach a policy that allows creating S3 buckets and IAM resources used by Terraform.
4) Create an access key for the user and copy:
   - Access key ID → `AWS_ACCESS_KEY_ID`
   - Secret access key → `AWS_SECRET_ACCESS_KEY`

## How to save secrets in GitHub
In your GitHub repo:
1) Go to Settings → Secrets and variables → Actions.
2) Add these Secrets:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `AWS_REGION`
3) Add these Repository Variables:
   - `BUCKET_NAME`
   - `AWS_REGION`
   - `CLOUDFRONT_DISTRIBUTION_ID` (optional): overrides the default distribution (`E16EV3IPFKLPDX`, www.phasezero.uk) whose cache is invalidated after each deploy. Terraform grants the deploy role `cloudfront:CreateInvalidation`/`GetInvalidation` on the distribution set in `terraform.tfvars`.
4) Add this Secret (for deployment via OIDC):
   - `AWS_ROLE_ARN`

## How to get the role ARN for AWS_ROLE_ARN
After running Terraform:
- The output `personal_website_github_actions_role_arn` is the role ARN.
- You can also find it in AWS Console → IAM → Roles → `personal-website-github-actions-role`.

## Workflows
- Create AWS resources: [create-aws-resources.yml](.github/workflows/create-aws-resources.yml)
- Deploy site to S3: [deploy-to-s3.yaml](.github/workflows/deploy-to-s3.yaml). It runs on push to `main` or manually. It publishes only `index.html`, `error.html` and `assets/`, removes stale objects, and sets cache headers (everything `no-cache` so browsers revalidate, except `assets/vendor/` cached for a week) and the JavaScript MIME type. It then smoke-tests the S3 website endpoint (homepage, module MIME type and the 404 page), invalidates CloudFront, waits for the invalidation to finish, and checks https://www.phasezero.uk/.

## First-time setup (bootstrap)
1) Add AWS secrets as described above.
2) Run the workflow “Create AWS Resources (Terraform)”.
3) Copy the output role ARN into `AWS_ROLE_ARN` secret.
4) Add `BUCKET_NAME` and `AWS_REGION` repository variables.
5) Push to `main` to trigger deployment.
