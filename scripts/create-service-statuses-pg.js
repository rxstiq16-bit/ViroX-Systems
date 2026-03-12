process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.POSTGRES_URL,
  ssl: true,
});

async function main() {
  await client.connect();
  console.log("Connected to database");

  // Create the table
  await client.query(`
    CREATE TABLE IF NOT EXISTS service_statuses (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'delayed', 'closed')),
      delay_reason TEXT,
      updated_at TIMESTAMPTZ DEFAULT now()
    );
  `);
  console.log("Table created");

  // Enable RLS
  await client.query(`ALTER TABLE service_statuses ENABLE ROW LEVEL SECURITY;`);
  console.log("RLS enabled");

  // Create public read policy
  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'service_statuses' AND policyname = 'Public read access'
      ) THEN
        EXECUTE 'CREATE POLICY "Public read access" ON service_statuses FOR SELECT USING (true)';
      END IF;
    END $$;
  `);
  console.log("RLS policy created");

  // Create full access for authenticated policy
  await client.query(`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'service_statuses' AND policyname = 'Authenticated full access'
      ) THEN
        EXECUTE 'CREATE POLICY "Authenticated full access" ON service_statuses FOR ALL TO authenticated USING (true) WITH CHECK (true)';
      END IF;
    END $$;
  `);
  console.log("Auth policy created");

  // Seed default services if empty
  const { rows } = await client.query('SELECT COUNT(*) as count FROM service_statuses');
  if (parseInt(rows[0].count) === 0) {
    const services = [
      { id: 'branding', label: 'Branding & Identity' },
      { id: 'community', label: 'Community Graphics' },
      { id: 'gaming', label: 'Gaming Assets' },
      { id: 'business', label: 'Business Design' },
      { id: 'marketing', label: 'Marketing Materials' },
      { id: 'uiAssets', label: 'UI Assets' },
      { id: 'logoDesign', label: 'Logo Design' },
    ];
    for (const s of services) {
      await client.query(
        'INSERT INTO service_statuses (id, label, status) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
        [s.id, s.label, 'open']
      );
    }
    console.log("Seeded", services.length, "services");
  } else {
    console.log("Table already has", rows[0].count, "rows, skipping seed");
  }

  await client.end();
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
