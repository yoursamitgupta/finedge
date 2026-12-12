# Architecture — FinEdge

## System Flow

```mermaid
flowchart LR
    Raw_SMS --> PII_Masker --> Local_Intent_Classifier --> Card_Reward_Router
```

## Deterministic Execution & Failure Modes
- Designed for local-first, low-latency deterministic execution with zero hidden network dependencies.
- Invalid inputs fail closed or return explicit structured error states without crashing the host pipeline.
