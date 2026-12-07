import { relations, sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgSequence,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const beneficiariesCodeSequence = pgSequence('beneficiaries_code_seq');
export const consentsCodeSequence = pgSequence('consents_code_seq');

// 1. profiles
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fullName: text('full_name').notNull(),
    username: text('username'),
    email: text('email').unique(),
    phone: text('phone').unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull(), // 'beneficiary' | 'field_worker' | 'supervisor' | 'admin'
    workerType: text('worker_type'), // 'ASHA' | 'AWW' | 'ANM' | null
    areaCode: text('area_code'),
    supervisorId: uuid('supervisor_id').references((): AnyPgColumn => profiles.id, { onDelete: 'set null' }),
    language: text('language').notNull().default('te'), // 'te' | 'en'
    status: text('status').notNull().default('active'), // 'active' | 'inactive'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_profiles_area_code').on(table.areaCode),
    index('idx_profiles_role_status').on(table.role, table.status),
    index('idx_profiles_supervisor_id').on(table.supervisorId),
    uniqueIndex('uq_profiles_username_lower').on(sql`lower(${table.username})`),
  ]
);

// 2. beneficiaries
export const beneficiaries = pgTable(
  'beneficiaries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    beneficiaryCode: text('beneficiary_code')
      .notNull()
      .default(sql`public.next_beneficiary_code()`),
    profileId: uuid('profile_id').references(() => profiles.id, { onDelete: 'set null' }),
    registeredBy: uuid('registered_by')
      .references(() => profiles.id, { onDelete: 'restrict' })
      .notNull(),
    assignedWorkerId: uuid('assigned_worker_id').references(() => profiles.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    dob: date('dob').notNull(),
    category: text('category').notNull(), // 'pregnant_woman' | 'lactating_mother' | 'adolescent_girl' | 'woman' | 'parent_guardian'
    village: text('village').notNull(),
    mandal: text('mandal').notNull(),
    habitationType: text('habitation_type').notNull().default('rural'),
    areaCode: text('area_code').notNull(),
    phone: text('phone'),
    registrationStatus: text('registration_status').notNull().default('pending'),
    registrationStatusChangedAt: timestamp('registration_status_changed_at', { withTimezone: true }),
    registrationStatusChangedBy: uuid('registration_status_changed_by').references(() => profiles.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_beneficiaries_beneficiary_code').on(table.beneficiaryCode),
    index('idx_beneficiaries_assigned_worker').on(table.assignedWorkerId),
    index('idx_beneficiaries_area_code').on(table.areaCode),
    index('idx_beneficiaries_area_registration_status').on(table.areaCode, table.registrationStatus),
    index('idx_beneficiaries_profile_id').on(table.profileId),
  ]
);

// 3. pregnancies
export const pregnancies = pgTable(
  'pregnancies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    beneficiaryId: uuid('beneficiary_id')
      .references(() => beneficiaries.id, { onDelete: 'cascade' })
      .notNull(),
    lmpDate: date('lmp_date').notNull(),
    edd: date('edd').notNull(),
    gravida: integer('gravida').notNull().default(1),
    status: text('status').notNull().default('active'), // 'active' | 'delivered' | 'closed'
    riskFlag: boolean('risk_flag').notNull().default(false),
    riskReason: text('risk_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_pregnancies_beneficiary').on(table.beneficiaryId),
    index('idx_pregnancies_risk_status').on(table.status, table.riskFlag),
  ]
);

// 4. anc_visits
export const ancVisits = pgTable(
  'anc_visits',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pregnancyId: uuid('pregnancy_id')
      .references(() => pregnancies.id, { onDelete: 'cascade' })
      .notNull(),
    dueDate: date('due_date').notNull(),
    visitDate: date('visit_date'),
    status: text('status').notNull().default('scheduled'), // 'scheduled' | 'completed' | 'missed'
    hbValue: numeric('hb_value', { precision: 4, scale: 1 }),
    bpSystolic: integer('bp_systolic'),
    bpDiastolic: integer('bp_diastolic'),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }),
    ifaGiven: boolean('ifa_given').notNull().default(false),
    recordedBy: uuid('recorded_by')
      .references(() => profiles.id, { onDelete: 'restrict' })
      .notNull(),
  },
  (table) => [
    index('idx_anc_visits_pregnancy').on(table.pregnancyId),
    index('idx_anc_visits_due_date').on(table.dueDate),
    index('idx_anc_visits_status').on(table.status),
  ]
);

// 5. children
export const children = pgTable(
  'children',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    motherId: uuid('mother_id')
      .references(() => beneficiaries.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    dob: date('dob').notNull(),
    sex: text('sex').notNull(), // 'female' | 'male' | 'other'
    anganwadiCentre: text('anganwadi_centre').notNull(),
  },
  (table) => [index('idx_children_mother').on(table.motherId)]
);

// 6. growth_records
export const growthRecords = pgTable(
  'growth_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    childId: uuid('child_id')
      .references(() => children.id, { onDelete: 'cascade' })
      .notNull(),
    measuredOn: date('measured_on').notNull(),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
    heightCm: numeric('height_cm', { precision: 5, scale: 2 }).notNull(),
    muacCm: numeric('muac_cm', { precision: 4, scale: 1 }),
    flag: text('flag').notNull().default('normal'), // 'normal' | 'monitor' | 'review_required' | 'urgent_review'
    recordedBy: uuid('recorded_by')
      .references(() => profiles.id, { onDelete: 'restrict' })
      .notNull(),
  },
  (table) => [
    index('idx_growth_records_child').on(table.childId, table.measuredOn),
    index('idx_growth_records_flag').on(table.flag),
  ]
);

// 7. schemes
export const schemes = pgTable(
  'schemes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    nameEn: text('name_en').notNull(),
    nameTe: text('name_te').notNull(),
    category: text('category').notNull(),
    summaryEn: text('summary_en').notNull(),
    summaryTe: text('summary_te').notNull(),
    eligibilityNotes: text('eligibility_notes').notNull(),
    documentsNeeded: jsonb('documents_needed').$type<string[]>().notNull().default([]),
    officialSourceUrl: text('official_source_url').notNull(),
    lastVerifiedOn: date('last_verified_on').notNull(),
    verifiedBy: text('verified_by').notNull(),
  },
  (table) => [index('idx_schemes_category').on(table.category)]
);

// 8. referrals
export const referrals = pgTable(
  'referrals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    beneficiaryId: uuid('beneficiary_id')
      .references(() => beneficiaries.id, { onDelete: 'cascade' })
      .notNull(),
    source: text('source').notNull(),
    reason: text('reason').notNull(),
    assignedTo: uuid('assigned_to').references(() => profiles.id, { onDelete: 'set null' }),
    status: text('status').notNull().default('open'), // 'open' | 'assigned' | 'escalated' | 'closed'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_referrals_beneficiary').on(table.beneficiaryId),
    index('idx_referrals_assigned_status').on(table.assignedTo, table.status),
  ]
);

// 9. consents
export const consents = pgTable(
  'consents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    consentCode: text('consent_code')
      .notNull()
      .default(sql`public.next_consent_code()`),
    beneficiaryId: uuid('beneficiary_id')
      .references(() => beneficiaries.id, { onDelete: 'cascade' })
      .notNull(),
    purpose: text('purpose').notNull(),
    givenBy: text('given_by').notNull(),
    language: text('language').notNull().default('te'),
    givenAt: timestamp('given_at', { withTimezone: true }).defaultNow().notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('uq_consents_consent_code').on(table.consentCode),
    index('idx_consents_beneficiary').on(table.beneficiaryId),
  ]
);

// 10. audit_logs
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorId: uuid('actor_id')
      .references(() => profiles.id, { onDelete: 'restrict' })
      .notNull(),
    action: text('action').notNull(),
    tableName: text('table_name').notNull(),
    recordId: uuid('record_id'),
    loggedAt: timestamp('logged_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_audit_logs_actor').on(table.actorId),
    index('idx_audit_logs_logged_at').on(table.loggedAt),
    index('idx_audit_logs_table_record').on(table.tableName, table.recordId),
  ]
);

// Relations
export const profilesRelations = relations(profiles, ({ many }) => ({
  assignedBeneficiaries: many(beneficiaries, { relationName: 'assignedWorker' }),
  registeredBeneficiaries: many(beneficiaries, { relationName: 'registeredBy' }),
  auditEntries: many(auditLogs),
}));

export const beneficiariesRelations = relations(beneficiaries, ({ one, many }) => ({
  profile: one(profiles, { fields: [beneficiaries.profileId], references: [profiles.id] }),
  assignedWorker: one(profiles, {
    fields: [beneficiaries.assignedWorkerId],
    references: [profiles.id],
    relationName: 'assignedWorker',
  }),
  pregnancies: many(pregnancies),
  children: many(children),
  consents: many(consents),
  referrals: many(referrals),
}));

export const pregnanciesRelations = relations(pregnancies, ({ one, many }) => ({
  beneficiary: one(beneficiaries, {
    fields: [pregnancies.beneficiaryId],
    references: [beneficiaries.id],
  }),
  ancVisits: many(ancVisits),
}));

export const ancVisitsRelations = relations(ancVisits, ({ one }) => ({
  pregnancy: one(pregnancies, {
    fields: [ancVisits.pregnancyId],
    references: [pregnancies.id],
  }),
}));

export const childrenRelations = relations(children, ({ one, many }) => ({
  mother: one(beneficiaries, {
    fields: [children.motherId],
    references: [beneficiaries.id],
  }),
  growthRecords: many(growthRecords),
}));

export const growthRecordsRelations = relations(growthRecords, ({ one }) => ({
  child: one(children, {
    fields: [growthRecords.childId],
    references: [children.id],
  }),
}));
