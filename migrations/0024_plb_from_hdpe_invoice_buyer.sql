-- PLB duct pipe starts as a copy of HDPE pipe: same grades, sizes, PN, weights, roll lengths and rates.
-- Only what is missing is filled; anything already entered for PLB is left alone.
insert into products (id, category, rate_group_id, name, grade, roll, size_mm, inch, pn, roll_lengths, unit,
  weight_kg, gst_rate, hsn, sort, active)
  select lower(hex(randomblob(16))), 'plb', 'plb:' || p.grade,
    case when p.name like '%HDPE Pipe%' then replace(p.name, 'HDPE Pipe', 'PLB Duct Pipe')
      else 'PLB Duct Pipe ' || p.name end,
    p.grade, p.roll, p.size_mm, p.inch, p.pn, p.roll_lengths, p.unit, p.weight_kg, p.gst_rate, p.hsn, p.sort, 1
  from products p
  where p.category = 'pipe' and p.active = 1 and p.grade in ('PE63', 'PE80', 'PE100')
    and exists (select 1 from categories where id = 'plb')
    and not exists (select 1 from products t where t.category = 'plb' and t.grade = p.grade
      and t.size_mm is p.size_mm and t.pn is p.pn and coalesce(t.roll, 'complete') = coalesce(p.roll, 'complete'));

update rates set (raw_kg, raw_kg_non_isi, production_kg, transport_kg, margin, margin_is_pct) =
  (select s.raw_kg, s.raw_kg_non_isi, s.production_kg, s.transport_kg, s.margin, s.margin_is_pct from rates s
    where s.profile_id = rates.profile_id and s.preset_id = rates.preset_id
      and s.group_id = 'pipe:' || substr(rates.group_id, 5))
  where group_id like 'plb:%' and raw_kg = 0 and raw_kg_non_isi is null and production_kg = 0
    and transport_kg = 0 and margin = 0
    and exists (select 1 from rates s where s.profile_id = rates.profile_id and s.preset_id = rates.preset_id
      and s.group_id = 'pipe:' || substr(rates.group_id, 5));

insert or ignore into brand_raw (profile_id, brand_id, group_id, raw_kg, raw_kg_non_isi)
  select profile_id, brand_id, 'plb:' || substr(group_id, 6), raw_kg, raw_kg_non_isi
  from brand_raw where group_id like 'pipe:%';

-- Invoices print the same buyer block as quotations: keep the rest of the customer record with the snapshot.
-- Existing invoices are filled from the customer on their quotation.
alter table invoices add column buyer_more text; -- JSON {contact_person, email, state, pan, ship_to}
update invoices set buyer_more =
  (select json_object('contact_person', c.contact_person, 'email', c.email, 'state', c.state, 'pan', c.pan,
      'ship_to', c.ship_to)
    from quotes q join customers c on c.id = q.customer_id where q.id = invoices.quote_id);
