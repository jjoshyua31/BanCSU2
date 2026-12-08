-- BanCSU database schema (PostgreSQL). Safe to run many times.
CREATE SEQUENCE IF NOT EXISTS account_number_seq START 1000000001;

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('member','organization','admin')),
  full_name     TEXT NOT NULL,
  org_name      TEXT,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending','rejected','suspended')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts (
  id             SERIAL PRIMARY KEY,
  user_id        INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL UNIQUE,
  balance        NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id                      SERIAL PRIMARY KEY,
  reference               TEXT NOT NULL UNIQUE,
  account_id              INT NOT NULL REFERENCES accounts(id),
  type                    TEXT NOT NULL CHECK (type IN ('deposit','withdrawal','transfer_in','transfer_out','loan_disbursement','loan_repayment')),
  amount                  NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  balance_after           NUMERIC(14,2) NOT NULL,
  counterparty_account_id INT REFERENCES accounts(id),
  note                    TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tx_account_date ON transactions(account_id, created_at DESC);

-- deposit / withdrawal requests waiting for admin approval
CREATE TABLE IF NOT EXISTS requests (
  id         SERIAL PRIMARY KEY,
  account_id INT NOT NULL REFERENCES accounts(id),
  kind       TEXT NOT NULL CHECK (kind IN ('deposit','withdrawal')),
  amount     NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  note       TEXT,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by INT REFERENCES users(id),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS loans (
  id            SERIAL PRIMARY KEY,
  user_id       INT NOT NULL REFERENCES users(id),
  principal     NUMERIC(14,2) NOT NULL CHECK (principal > 0),
  interest_rate NUMERIC(5,2)  NOT NULL,           -- annual %, locked when applied
  term_months   INT NOT NULL CHECK (term_months BETWEEN 1 AND 60),
  total_due     NUMERIC(14,2) NOT NULL,
  amount_paid   NUMERIC(14,2) NOT NULL DEFAULT 0,
  purpose       TEXT,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','paid')),
  due_date      TIMESTAMPTZ,
  paid_at       TIMESTAMPTZ,
  early_payer   BOOLEAN NOT NULL DEFAULT FALSE,
  decided_by    INT REFERENCES users(id),
  decided_at    TIMESTAMPTZ,
  decision_note TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO settings(key,value) VALUES
  ('loan_interest_rate','12'),
  ('max_loan_amount','100000'),
  ('min_transaction','1'),
  ('max_transaction','500000')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS audit_log (
  id         SERIAL PRIMARY KEY,
  actor_id   INT REFERENCES users(id),
  action     TEXT NOT NULL,
  detail     JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
