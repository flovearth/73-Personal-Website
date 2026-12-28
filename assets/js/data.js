// Single source of truth for the 3D cluster, the skills section and the keyboard explorer.
export const GROUPS = [
  { id: 'cloud', label: 'AWS Cloud', dark: '#ff9d2e', light: '#c2410c',
    info: 'Designing and evolving multi-account AWS platforms with Terraform: compute, networking, edge, identity and data services.' },
  { id: 'k8s', label: 'Kubernetes', dark: '#38bdf8', light: '#0369a1',
    info: 'Running EKS platforms with Helm and Flux, zero-downtime deployments, event-driven autoscaling and platform migrations.' },
  { id: 'iac', label: 'Infrastructure as Code', dark: '#a78bfa', light: '#6d28d9',
    info: 'Everything reproducible: Terraform for infrastructure, GitOps for delivery, code review for every change.' },
  { id: 'cicd', label: 'CI/CD & Automation', dark: '#4ade80', light: '#047857',
    info: '100+ pipelines across GitHub Actions, Jenkins and CircleCI, plus Bash and Python tooling that removes repetitive work.' },
  { id: 'observe', label: 'Observability', dark: '#f472b6', light: '#be185d',
    info: 'Metrics, logs and alerting that surface performance and infrastructure issues before they reach production.' },
  { id: 'security', label: 'Security', dark: '#fb7185', light: '#be123c',
    info: '160+ improvements that took AWS Security Hub scores from 34 to 87 across four accounts. Secrets, identity, edge protection and pipeline hardening.' },
  { id: 'data', label: 'Data & Streaming', dark: '#818cf8', light: '#4338ca',
    info: 'Provisioning, resilience, backup and recovery for relational, NoSQL and streaming platforms.' },
  { id: 'finops', label: 'FinOps', dark: '#facc15', light: '#a16207',
    info: 'Year-on-year AWS cost reductions over four years, most recently 11–35% across three accounts, without compromising reliability.' },
  { id: 'projects', label: 'Projects', dark: '#2dd4bf', light: '#0f766e',
    info: 'Open-source and community work: learning platforms, early-warning systems, GitHub-as-code and automation tooling.' },
  { id: 'community', label: 'Community', dark: '#fdba74', light: '#9a3412',
    info: 'Founded and led a volunteer Cloud Engineering community: 27 events, workshops and mentoring in Linux, AWS, Terraform and Docker.' },
];

export const ME = {
  id: 'me', label: 'Feyz', group: null,
  info: 'Cloud Platform & DevOps Engineer. 6+ years building secure, reliable and cost-efficient AWS platforms, and 9 years in IT.',
};

// [id, label, group, info, link?]
const raw = [
  ['ec2', 'EC2', 'cloud', 'Compute, launch templates and autoscaling groups.'],
  ['eks', 'EKS', 'cloud', 'Four EKS clusters designed, automated and evolved with Terraform.'],
  ['lambda', 'Lambda', 'cloud', 'Serverless architectures, including a fully serverless education platform.'],
  ['s3', 'S3', 'cloud', 'Storage, backups, static hosting and log archives.'],
  ['vpc', 'VPC', 'cloud', 'Networking, cross-account connectivity and private access patterns.'],
  ['route53', 'Route 53', 'cloud', 'DNS design and the first hop in end-to-end request tracing.'],
  ['cloudfront', 'CloudFront', 'cloud', 'Edge delivery and caching in front of applications.'],
  ['iam', 'IAM', 'cloud', 'Least-privilege roles, OIDC federation for pipelines and cross-account access.'],
  ['orgs', 'Organizations', 'cloud', 'Multi-account structure and service control policies.'],

  ['kubernetes', 'Kubernetes', 'k8s', 'Workload scheduling, networking, probes and zero-downtime rollouts.'],
  ['helm', 'Helm', 'k8s', 'Packaging and versioning applications, and tracing chart image dependencies.'],
  ['flux', 'Flux', 'k8s', 'GitOps continuous delivery for cluster workloads.'],
  ['docker', 'Docker', 'k8s', 'Containerised microservices, image hardening and Docker Swarm.'],
  ['keda', 'KEDA', 'k8s', 'Event-driven autoscaling on queue and stream depth.'],
  ['ecs', 'ECS', 'k8s', 'Container workloads where a full Kubernetes platform is not needed.'],
  ['migration', '30+ migrations', 'k8s', 'Led the production migration of 30+ applications and services to a new platform across three development teams.'],

  ['terraform', 'Terraform', 'iac', 'Primary tool for designing and evolving infrastructure: modules, state and reviewable plans.'],
  ['cfn', 'CloudFormation', 'iac', 'AWS-native templates where they fit best.'],
  ['ansible', 'Ansible', 'iac', 'Configuration management, including automated Linux user lifecycle (99% faster).'],
  ['gitops', 'GitOps', 'iac', 'Git as the source of truth for both infrastructure and delivery.'],

  ['gha', 'GitHub Actions', 'cicd', 'Workflows with OIDC to AWS, reusable actions and security-scanned pipelines. This site is deployed by one.'],
  ['jenkins', 'Jenkins', 'cicd', 'Pipelines, plus Terraform-based backup and one-trigger disaster recovery.'],
  ['circleci', 'CircleCI', 'cicd', 'Build and deploy pipelines for application teams.'],
  ['bash', 'Bash', 'cicd', 'My strongest scripting tool: small utilities through to complex operational workflows.'],
  ['python', 'Python', 'cicd', 'Tooling, integrations and automation that connect systems.'],

  ['prometheus', 'Prometheus', 'observe', 'Cluster and application metrics.'],
  ['grafana', 'Grafana', 'observe', 'Dashboards that make platform health visible to every team.'],
  ['opensearch', 'OpenSearch', 'observe', 'Log search and analytics, including an Elasticsearch-to-OpenSearch migration.'],
  ['newrelic', 'New Relic', 'observe', 'Application performance monitoring and alerting.'],
  ['cloudwatch', 'CloudWatch', 'observe', 'AWS-native metrics, logs and alarms.'],
  ['rca', 'Incident & RCA', 'observe', 'On-call ownership and root cause analysis that leads to preventative improvements.'],

  ['securityhub', 'Security Hub', 'security', 'Score raised from 34 to 87 across four AWS accounts through 160+ improvements.'],
  ['waf', 'WAF', 'security', 'Evolving edge protection rules to respond to emerging threats.'],
  ['vault', 'Vault', 'security', 'HashiCorp Vault for secrets, including automated credential rotation.'],
  ['secrets', 'Secrets Manager', 'security', 'Moving Kubernetes secrets to AWS Secrets Manager via the CSI driver.'],
  ['oauth', 'OAuth2 / OIDC', 'security', 'Authentication flows and identity provider integration.'],
  ['policy', 'Policy as code', 'security', 'Guardrails enforced automatically, not by convention.'],
  ['supply', 'Pipeline security', 'security', 'Scanning workflows and repositories for weaknesses and exposed credentials.'],

  ['rds', 'RDS', 'data', 'Oracle and MySQL: provisioning, storage autoscaling, upgrades and recovery.'],
  ['dynamodb', 'DynamoDB', 'data', 'Serverless NoSQL with backup and recovery automated in Terraform.'],
  ['mongodb', 'MongoDB', 'data', 'Document database operations and connectivity.'],
  ['kafka', 'Kafka', 'data', 'Confluent Cloud streaming, Kafdrop guardrails and automated credential rotation.'],
  ['sqs', 'SQS / SNS', 'data', 'Messaging and eventing between services, with EventBridge.'],
  ['redis', 'Redis', 'data', 'Caching layers for application performance.'],

  ['rightsizing', 'Rightsizing', 'finops', 'Matching capacity to real workload behaviour, not guesses.'],
  ['nodegroups', 'Node design', 'finops', 'Redesigning node groups for performance, resilience and cost at the same time.'],
  ['autoscale', 'Autoscaling', 'finops', 'Paying for capacity only when demand needs it.'],
  ['capacity', 'Capacity planning', 'finops', 'An engineering and business decision: workload, availability, limits and cost together.'],

  ['learnops', 'LearnOps', 'projects', 'Open-source DevOps learning platform on Google Cloud. I led it from concept to delivery, including the DevOps engineering.', 'https://github.com/Bilgisayar-Kavramlari-Toplulugu/project-learnops'],
  ['mhews', 'UN Early Warning', 'projects', 'DevOps Lead on the United Nations Multi-Hazard Early Warning System project for Madagascar.', 'https://www.mhews.org'],
  ['ghinfra', 'GitHub as code', 'projects', 'Manage a whole GitHub organisation with Terraform: repos, teams and guardrails, with nightly drift reversal.', 'https://github.com/flovearth/74-github-infra'],
  ['winserver', 'Windows on AWS', 'projects', 'Terraform-provisioned Windows servers in any region with auto-stop and one-link start.', 'https://github.com/flovearth/project-two'],
  ['jenkinsdr', 'Jenkins DR', 'projects', 'Backup and one-click disaster recovery for Jenkins on AWS.', 'https://github.com/flovearth/22_jenkins-disaster-recovery'],
  ['dexter', 'Dexter AI', 'projects', 'Network security platform combining signature-based intrusion detection with ML anomaly detection.'],
  ['privacy', 'Cookie Rejector', 'projects', 'Open-source Chrome extension that rejects non-essential cookies automatically, with safety checks and no network requests.', 'https://github.com/flovearth/pruva-cookie-rejector'],

  ['bkt', 'Cloud community', 'community', 'Founded and led a volunteer Cloud Engineering community: 27 events.'],
  ['mentoring', 'Mentoring', 'community', 'Mentoring students and engineers in Linux, cloud, Terraform, Docker and certifications.'],
  ['workshops', 'Workshops', 'community', 'Seven hands-on technical workshops and two community projects.'],
  ['writing', 'Writing', 'community', 'Articles on Kubernetes, FinOps and DevOps practice.'],
];

export const NODES = raw.map(([id, label, group, info, link]) => ({ id, label, group, info, link }));

// Cross-group relationships that make the cluster feel like a real system.
export const LINKS = [
  ['eks', 'kubernetes'], ['terraform', 'eks'], ['terraform', 'vpc'], ['gha', 'terraform'],
  ['flux', 'gitops'], ['helm', 'flux'], ['keda', 'sqs'], ['keda', 'kafka'], ['keda', 'autoscale'],
  ['route53', 'cloudfront'], ['cloudfront', 'waf'], ['waf', 'oauth'], ['iam', 'policy'],
  ['orgs', 'policy'], ['secrets', 'kubernetes'], ['vault', 'kafka'], ['vault', 'secrets'],
  ['securityhub', 'orgs'], ['supply', 'gha'], ['prometheus', 'kubernetes'], ['grafana', 'prometheus'],
  ['opensearch', 'migration'], ['rds', 'terraform'], ['dynamodb', 'terraform'], ['nodegroups', 'eks'],
  ['rightsizing', 'ec2'], ['capacity', 'rightsizing'], ['jenkinsdr', 'jenkins'], ['jenkinsdr', 's3'],
  ['ghinfra', 'terraform'], ['ghinfra', 'gha'], ['winserver', 'ec2'], ['learnops', 'gha'],
  ['learnops', 'bkt'], ['mentoring', 'bkt'], ['workshops', 'terraform'], ['rca', 'cloudwatch'],
  ['bash', 'ansible'], ['python', 'lambda'], ['migration', 'helm'], ['writing', 'kubernetes'],
];
