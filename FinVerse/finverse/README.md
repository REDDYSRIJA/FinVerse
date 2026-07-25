# FinVerse — AI-Powered Financial Orchestration Platform

**FinVerse** is a production-ready **NitroStack MCP Server** providing an end-to-end financial orchestration ecosystem tailored for gig workers, lenders, and micro-merchants.

---

## 🌟 Features & Architecture

FinVerse is built using the official **@nitrostack/core SDK** with a modular, decorator-based architecture (`@Module`, `@Tool`, `@Resource`, `@Prompt`, `@Injectable`, `@Widget`, `@HealthCheck`).

```
src/
├── index.ts                     # Main entry point & McpApplicationFactory bootstrap
├── app.module.ts                # Main application module & OAuth 2.1 configuration
├── modules/
│   ├── account-aggregator/      # Sahamati Account Aggregator integration
│   │   ├── aa.module.ts
│   │   ├── aa.tools.ts          # Tools & aa:// resources
│   │   └── aa.service.ts
│   ├── underwriting/            # Module A: Adaptive Credit Underwriting Engine
│   │   ├── underwriting.module.ts
│   │   ├── underwriting.tools.ts # Tools & loan_underwriting prompt
│   │   └── underwriting.service.ts
│   ├── fraud/                   # Module B: Anti-Collusion & Invoice Fraud Engine
│   │   ├── fraud.module.ts
│   │   ├── fraud.tools.ts       # Tools, fraud:// resources & fraud_analysis prompt
│   │   └── fraud.service.ts
│   ├── repayment/               # Module C: Smart Micro-Repayment Engine
│   │   ├── repayment.module.ts
│   │   ├── repayment.tools.ts   # Tools, repayment:// resources & repayment_advisor prompt
│   │   └── repayment.service.ts
│   ├── succession/              # AI Autonomous Succession Rails
│   │   ├── succession.module.ts
│   │   ├── succession.tools.ts  # Tools, succession:// resources & succession_assistant prompt
│   │   └── succession.service.ts
│   └── planner/                 # Intelligent Orchestrator & Task Support
│       ├── planner.module.ts
│       ├── planner.tools.ts     # generate_financial_health_report (Nitro Task)
│       └── planner.prompts.ts   # financial_health_summary & daily_financial_brief
├── services/                    # Shared core domain services
├── widgets/                     # Next.js interactive UI widgets
└── health/                      # System health check (@HealthCheck('system'))
```

---

## 🛠️ FinVerse MCP Features

### 1. Account Aggregator (`aa.module.ts`)
* **Tools**: `connect_account`, `fetch_transactions`, `fetch_bank_accounts`, `fetch_cashflow`, `disconnect_account`
* **Resources**: `aa://transactions`, `aa://cashflow`
* **Widget**: `financial-overview`

### 2. Adaptive Underwriting Engine (`underwriting.module.ts`)
* **Tools**: `calculate_income_velocity`, `calculate_income_stability`, `calculate_expense_ratio`, `calculate_repayment_score`, `recommend_credit_limit`, `generate_credit_report`
* **Prompt**: `loan_underwriting`
* **Widget**: `underwriting-score`

### 3. Fraud Detection Engine (`fraud.module.ts`)
* **Tools**: `generate_sha256_fingerprint`, `verify_invoice`, `detect_duplicate_financing`, `validate_gst`, `validate_ewaybill`, `validate_delivery`, `calculate_fraud_score`
* **Resources**: `fraud://alerts`, `gst://verification`
* **Prompt**: `fraud_analysis`
* **Widget**: `fraud-dashboard`

### 4. Smart Repayment Engine (`repayment.module.ts`)
* **Tools**: `generate_daily_repayment_plan`, `pause_repayment`, `resume_repayment`, `generate_upi_autopay`, `predict_default`, `simulate_cashflow`
* **Resource**: `repayment://history`
* **Prompt**: `repayment_advisor`
* **Widget**: `repayment-dashboard`

### 5. AI Succession Engine (`succession.module.ts`)
* **Tools**: `register_nominee`, `verify_death_registry`, `discover_assets`, `scan_death_certificate`, `generate_claim_forms`, `notify_nominee`, `transfer_assets`
* **Resource**: `succession://claims`
* **Prompt**: `succession_assistant`
* **Widget**: `succession-dashboard`

### 6. Intelligent Planner (`planner.module.ts`)
* **Tool**: `generate_financial_health_report` (Task enabled with real-time progress steps)
* **Prompts**: `financial_health_summary`, `daily_financial_brief`

---

## ⚡ Quick Start & Development

### 1. Installation
```bash
cd finverse
npm install
```

### 2. Environment Setup
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Production Build
```bash
npm run build
npm start
```

---

## 🔌 Opening in NitroStudio

To import FinVerse directly into NitroStudio:

1. Launch **NitroStudio**
2. Click **Add Server** → **Nitro Project**
3. Select the `finverse/` directory
4. FinVerse will load with zero manual configuration required! All tools, resources, prompts, tasks, and widgets will display automatically.
