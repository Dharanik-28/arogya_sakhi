import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db, isPostgresAvailable } from '../config/db.ts';
import { env } from '../config/env.ts';
import {
  ancVisits,
  auditLogs,
  beneficiaries,
  children,
  consents,
  growthRecords,
  pregnancies,
  profiles,
  referrals,
  schemes,
} from '../db/schema.ts';
import {
  AncVisitRecord,
  AuditLogRecord,
  BeneficiaryRecord,
  ChildRecord,
  ConsentRecord,
  demoStore,
  GrowthRecord,
  newUuid,
  PregnancyRecord,
  ProfileRecord,
  ReferralRecord,
  SchemeRecord,
} from '../services/demoStore.ts';

async function usePg(): Promise<boolean> {
  const available = await isPostgresAvailable();
  if (!available && !env.allowSyntheticFallback) {
    throw new Error(
      'Local PostgreSQL (arogya_sakhi) is unreachable. Start PostgreSQL on localhost:5432 and verify .env credentials.'
    );
  }
  return available;
}

function mapProfile(row: typeof profiles.$inferSelect): ProfileRecord {
  return {
    id: row.id,
    fullName: row.fullName,
    username: row.username,
    email: row.email,
    phone: row.phone,
    passwordHash: row.passwordHash,
    role: row.role as ProfileRecord['role'],
    workerType: (row.workerType as ProfileRecord['workerType']) ?? null,
    areaCode: row.areaCode,
    supervisorId: row.supervisorId,
    language: (row.language as 'te' | 'en') || 'te',
    status: (row.status as 'active' | 'inactive') || 'active',
    createdAt: row.createdAt.toISOString(),
  };
}

function mapBeneficiary(row: typeof beneficiaries.$inferSelect): BeneficiaryRecord {
  return {
    id: row.id,
    beneficiaryCode: row.beneficiaryCode,
    profileId: row.profileId,
    registeredBy: row.registeredBy,
    assignedWorkerId: row.assignedWorkerId,
    name: row.name,
    dob: row.dob,
    category: row.category as BeneficiaryRecord['category'],
    village: row.village,
    mandal: row.mandal,
    habitationType: row.habitationType as BeneficiaryRecord['habitationType'],
    areaCode: row.areaCode,
    phone: row.phone,
    registrationStatus: row.registrationStatus as BeneficiaryRecord['registrationStatus'],
    registrationStatusChangedAt: row.registrationStatusChangedAt?.toISOString() ?? null,
    registrationStatusChangedBy: row.registrationStatusChangedBy,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapPregnancy(row: typeof pregnancies.$inferSelect): PregnancyRecord {
  return {
    id: row.id,
    beneficiaryId: row.beneficiaryId,
    lmpDate: row.lmpDate,
    edd: row.edd,
    gravida: row.gravida,
    status: row.status as PregnancyRecord['status'],
    riskFlag: row.riskFlag,
    riskReason: row.riskReason,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapAncVisit(row: typeof ancVisits.$inferSelect): AncVisitRecord {
  return {
    id: row.id,
    pregnancyId: row.pregnancyId,
    dueDate: row.dueDate,
    visitDate: row.visitDate,
    status: row.status as AncVisitRecord['status'],
    hbValue: row.hbValue !== null ? Number(row.hbValue) : null,
    bpSystolic: row.bpSystolic,
    bpDiastolic: row.bpDiastolic,
    weightKg: row.weightKg !== null ? Number(row.weightKg) : null,
    ifaGiven: row.ifaGiven,
    recordedBy: row.recordedBy,
  };
}

function mapChild(row: typeof children.$inferSelect): ChildRecord {
  return {
    id: row.id,
    motherId: row.motherId,
    name: row.name,
    dob: row.dob,
    sex: row.sex as ChildRecord['sex'],
    anganwadiCentre: row.anganwadiCentre,
  };
}

function mapGrowth(row: typeof growthRecords.$inferSelect): GrowthRecord {
  return {
    id: row.id,
    childId: row.childId,
    measuredOn: row.measuredOn,
    weightKg: Number(row.weightKg),
    heightCm: Number(row.heightCm),
    muacCm: row.muacCm !== null ? Number(row.muacCm) : null,
    flag: row.flag as GrowthRecord['flag'],
    recordedBy: row.recordedBy,
  };
}

function mapScheme(row: typeof schemes.$inferSelect): SchemeRecord {
  return {
    id: row.id,
    nameEn: row.nameEn,
    nameTe: row.nameTe,
    category: row.category as SchemeRecord['category'],
    summaryEn: row.summaryEn,
    summaryTe: row.summaryTe,
    eligibilityNotes: row.eligibilityNotes,
    documentsNeeded: Array.isArray(row.documentsNeeded) ? row.documentsNeeded : [],
    officialSourceUrl: row.officialSourceUrl,
    lastVerifiedOn: row.lastVerifiedOn,
    verifiedBy: row.verifiedBy,
  };
}

function mapReferral(row: typeof referrals.$inferSelect): ReferralRecord {
  return {
    id: row.id,
    beneficiaryId: row.beneficiaryId,
    source: row.source as ReferralRecord['source'],
    reason: row.reason,
    assignedTo: row.assignedTo,
    status: row.status as ReferralRecord['status'],
    createdAt: row.createdAt.toISOString(),
    closedAt: row.closedAt ? row.closedAt.toISOString() : null,
  };
}

function mapConsent(row: typeof consents.$inferSelect): ConsentRecord {
  return {
    id: row.id,
    consentCode: row.consentCode,
    beneficiaryId: row.beneficiaryId,
    purpose: row.purpose,
    givenBy: row.givenBy,
    language: row.language as 'te' | 'en',
    givenAt: row.givenAt.toISOString(),
    withdrawnAt: row.withdrawnAt ? row.withdrawnAt.toISOString() : null,
  };
}

function nextDemoCode(prefix: string, existingCodes: string[]): string {
  const lastNumber = existingCodes.reduce((largest, code) => {
    const number = Number(code.slice(prefix.length));
    return Number.isSafeInteger(number) ? Math.max(largest, number) : largest;
  }, 0);
  return `${prefix}${String(lastNumber + 1).padStart(5, '0')}`;
}

function mapAuditLog(row: typeof auditLogs.$inferSelect): AuditLogRecord {
  return {
    id: row.id,
    actorId: row.actorId,
    action: row.action,
    tableName: row.tableName,
    recordId: row.recordId,
    loggedAt: row.loggedAt.toISOString(),
  };
}

export const healthRepository = {
  async requirePostgresAvailable(): Promise<void> {
    if (!(await isPostgresAvailable())) {
      throw new Error('PostgreSQL is unavailable; beneficiary records cannot be loaded or saved.');
    }
  },

  // ---------------- PROFILES ----------------
  async findProfileByIdentifier(identifier: string): Promise<ProfileRecord | null> {
    const normalized = identifier.trim().toLowerCase();
    if (await usePg()) {
      const rows = await db
        .select()
        .from(profiles)
        .where(
          or(
            sql`lower(${profiles.email}) = ${normalized}`,
            eq(profiles.phone, identifier.trim()),
            sql`lower(${profiles.username}) = ${normalized}`
          )
        )
        .limit(1);
      return rows[0] ? mapProfile(rows[0]) : null;
    }
    return (
      demoStore.profiles.find(
        (p) =>
          (p.email && p.email.toLowerCase() === normalized) ||
          (p.username && p.username.toLowerCase() === normalized) ||
          (p.phone && p.phone === identifier.trim())
      ) ?? null
    );
  },

  async findProfileById(id: string): Promise<ProfileRecord | null> {
    if (await usePg()) {
      const rows = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
      return rows[0] ? mapProfile(rows[0]) : null;
    }
    return demoStore.profiles.find((p) => p.id === id) ?? null;
  },

  async listProfiles(): Promise<ProfileRecord[]> {
    if (await usePg()) {
      const rows = await db.select().from(profiles).orderBy(desc(profiles.createdAt));
      return rows.map(mapProfile);
    }
    return [...demoStore.profiles].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listWorkersForSupervisor(supervisorId: string, areaCode: string): Promise<ProfileRecord[]> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(profiles)
        .where(
          and(
            eq(profiles.supervisorId, supervisorId),
            eq(profiles.role, 'field_worker'),
            eq(profiles.areaCode, areaCode)
          )
        )
        .orderBy(desc(profiles.createdAt));
      return rows.map(mapProfile);
    }
    return demoStore.profiles
      .filter(
        (profile) =>
          profile.supervisorId === supervisorId &&
          profile.role === 'field_worker' &&
          profile.areaCode === areaCode
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createManagedProfile(input: {
    fullName: string;
    username: string;
    email: string | null;
    phone: string;
    passwordHash: string;
    role: 'supervisor' | 'field_worker';
    workerType: ProfileRecord['workerType'];
    areaCode: string;
    supervisorId: string | null;
    language: 'te' | 'en';
    actorId: string;
  }): Promise<ProfileRecord> {
    if (await usePg()) {
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(profiles)
          .values({
            fullName: input.fullName,
            username: input.username,
            email: input.email,
            phone: input.phone,
            passwordHash: input.passwordHash,
            role: input.role,
            workerType: input.role === 'field_worker' ? input.workerType : null,
            areaCode: input.areaCode,
            supervisorId: input.supervisorId,
            language: input.language,
            status: 'active',
          })
          .returning();

        await tx.insert(auditLogs).values({
          actorId: input.actorId,
          action: input.role === 'supervisor' ? 'SUPERVISOR_CREATED' : 'FIELD_WORKER_CREATED',
          tableName: 'profiles',
          recordId: created.id,
        });

        return mapProfile(created);
      });
    }

    const usernameTaken = demoStore.profiles.some(
      (profile) => profile.username?.toLowerCase() === input.username.toLowerCase()
    );
    const emailTaken =
      input.email &&
      demoStore.profiles.some((profile) => profile.email?.toLowerCase() === input.email?.toLowerCase());
    const phoneTaken = demoStore.profiles.some((profile) => profile.phone === input.phone);
    if (usernameTaken || emailTaken || phoneTaken) {
      const error = new Error('A profile with this username, email, or phone already exists.') as Error & {
        code: string;
      };
      error.code = '23505';
      throw error;
    }

    const created: ProfileRecord = {
      id: newUuid(),
      fullName: input.fullName,
      username: input.username,
      email: input.email,
      phone: input.phone,
      passwordHash: input.passwordHash,
      role: input.role,
      workerType: input.role === 'field_worker' ? input.workerType : null,
      areaCode: input.areaCode,
      supervisorId: input.supervisorId,
      language: input.language,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    demoStore.profiles.push(created);
    demoStore.auditLogs.push({
      id: newUuid(),
      actorId: input.actorId,
      action: input.role === 'supervisor' ? 'SUPERVISOR_CREATED' : 'FIELD_WORKER_CREATED',
      tableName: 'profiles',
      recordId: created.id,
      loggedAt: new Date().toISOString(),
    });
    return created;
  },

  async updateManagedWorkerStatus(
    id: string,
    supervisorId: string,
    areaCode: string,
    status: 'active' | 'inactive'
  ): Promise<ProfileRecord | null> {
    if (await usePg()) {
      const [row] = await db
        .update(profiles)
        .set({ status })
        .where(
          and(
            eq(profiles.id, id),
            eq(profiles.supervisorId, supervisorId),
            eq(profiles.role, 'field_worker'),
            eq(profiles.areaCode, areaCode)
          )
        )
        .returning();
      return row ? mapProfile(row) : null;
    }
    const found = demoStore.profiles.find(
      (profile) =>
        profile.id === id &&
        profile.supervisorId === supervisorId &&
        profile.role === 'field_worker' &&
        profile.areaCode === areaCode
    );
    if (!found) return null;
    found.status = status;
    return found;
  },

  async listBeneficiaryCodesByIds(ids: string[]): Promise<Array<{ id: string; code: string }>> {
    if (ids.length === 0) return [];
    if (await usePg()) {
      return db
        .select({ id: beneficiaries.id, code: beneficiaries.beneficiaryCode })
        .from(beneficiaries)
        .where(inArray(beneficiaries.id, ids));
    }
    return demoStore.beneficiaries
      .filter((beneficiary) => ids.includes(beneficiary.id))
      .map((beneficiary) => ({ id: beneficiary.id, code: beneficiary.beneficiaryCode }));
  },

  async findDefaultWorkerForArea(areaCode: string): Promise<ProfileRecord | null> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(profiles)
        .where(eq(profiles.role, 'field_worker'))
        .limit(20);
      const exact = rows.find((r) => r.areaCode === areaCode && r.status === 'active');
      const anyActive = rows.find((r) => r.status === 'active');
      return exact ? mapProfile(exact) : anyActive ? mapProfile(anyActive) : null;
    }
    const exact = demoStore.profiles.find(
      (p) => p.role === 'field_worker' && p.areaCode === areaCode && p.status === 'active'
    );
    return (
      exact ??
      demoStore.profiles.find((p) => p.role === 'field_worker' && p.status === 'active') ??
      null
    );
  },

  async createProfileWithOptionalBeneficiary(input: {
    fullName: string;
    email: string | null;
    phone: string | null;
    passwordHash: string;
    role: 'beneficiary' | 'field_worker';
    workerType: 'ASHA' | 'AWW' | 'ANM' | null;
    areaCode: string;
    language: 'te' | 'en';
    beneficiary?: {
      dob: string;
      category: BeneficiaryRecord['category'];
      village: string;
      mandal: string;
      habitationType: BeneficiaryRecord['habitationType'];
      consentPurpose: string;
      assignedWorkerId: string | null;
    };
  }): Promise<{ profile: ProfileRecord; beneficiary?: BeneficiaryRecord; consent?: ConsentRecord }> {
    if (await usePg()) {
      return await db.transaction(async (tx) => {
        const [createdProfile] = await tx
          .insert(profiles)
          .values({
            fullName: input.fullName,
            username: null,
            email: input.email ? input.email.toLowerCase() : null,
            phone: input.phone || null,
            passwordHash: input.passwordHash,
            role: input.role,
            workerType: input.workerType,
            areaCode: input.areaCode,
            supervisorId: null,
            language: input.language,
            status: 'active',
          })
          .returning();

        let createdBeneficiary: BeneficiaryRecord | undefined;
        let createdConsent: ConsentRecord | undefined;

        if (input.role === 'beneficiary' && input.beneficiary) {
          const [ben] = await tx
            .insert(beneficiaries)
            .values({
              profileId: createdProfile.id,
              registeredBy: createdProfile.id,
              assignedWorkerId: input.beneficiary.assignedWorkerId,
              name: input.fullName,
              dob: input.beneficiary.dob,
              category: input.beneficiary.category,
              village: input.beneficiary.village,
              mandal: input.beneficiary.mandal,
              habitationType: input.beneficiary.habitationType,
              areaCode: input.areaCode,
              phone: input.phone || null,
            })
            .returning();

          const [con] = await tx
            .insert(consents)
            .values({
              beneficiaryId: ben.id,
              purpose: input.beneficiary.consentPurpose,
              givenBy: `${input.fullName} (Self)`,
              language: input.language,
            })
            .returning();

          await tx.insert(auditLogs).values({
            actorId: createdProfile.id,
            action: 'BENEFICIARY_SELF_REGISTERED_WITH_CONSENT',
            tableName: 'beneficiaries',
            recordId: ben.id,
          });

          createdBeneficiary = mapBeneficiary(ben);
          createdConsent = mapConsent(con);
        } else {
          await tx.insert(auditLogs).values({
            actorId: createdProfile.id,
            action: 'PROFILE_REGISTERED',
            tableName: 'profiles',
            recordId: createdProfile.id,
          });
        }

        return {
          profile: mapProfile(createdProfile),
          beneficiary: createdBeneficiary,
          consent: createdConsent,
        };
      });
    }

    const now = new Date().toISOString();
    const profile: ProfileRecord = {
      id: newUuid(),
      fullName: input.fullName,
      username: null,
      email: input.email ? input.email.toLowerCase() : null,
      phone: input.phone || null,
      passwordHash: input.passwordHash,
      role: input.role,
      workerType: input.workerType,
      areaCode: input.areaCode,
      supervisorId: null,
      language: input.language,
      status: 'active',
      createdAt: now,
    };
    demoStore.profiles.push(profile);

    let createdBeneficiary: BeneficiaryRecord | undefined;
    let createdConsent: ConsentRecord | undefined;

    if (input.role === 'beneficiary' && input.beneficiary) {
      createdBeneficiary = {
        id: newUuid(),
        beneficiaryCode: nextDemoCode(
          'BEN',
          demoStore.beneficiaries.map((beneficiary) => beneficiary.beneficiaryCode)
        ),
        profileId: profile.id,
        registeredBy: profile.id,
        assignedWorkerId: input.beneficiary.assignedWorkerId,
        name: input.fullName,
        dob: input.beneficiary.dob,
        category: input.beneficiary.category,
        village: input.beneficiary.village,
        mandal: input.beneficiary.mandal,
        habitationType: input.beneficiary.habitationType,
        areaCode: input.areaCode,
        phone: input.phone || null,
        registrationStatus: 'pending',
        registrationStatusChangedAt: null,
        registrationStatusChangedBy: null,
        createdAt: now,
      };
      demoStore.beneficiaries.push(createdBeneficiary);

      createdConsent = {
        id: newUuid(),
        consentCode: nextDemoCode(
          'CON',
          demoStore.consents.map((consent) => consent.consentCode)
        ),
        beneficiaryId: createdBeneficiary.id,
        purpose: input.beneficiary.consentPurpose,
        givenBy: `${input.fullName} (Self)`,
        language: input.language,
        givenAt: now,
        withdrawnAt: null,
      };
      demoStore.consents.push(createdConsent);

      demoStore.auditLogs.push({
        id: newUuid(),
        actorId: profile.id,
        action: 'BENEFICIARY_SELF_REGISTERED_WITH_CONSENT',
        tableName: 'beneficiaries',
        recordId: createdBeneficiary.id,
        loggedAt: now,
      });
    }

    return { profile, beneficiary: createdBeneficiary, consent: createdConsent };
  },

  async updateProfileStatus(id: string, status: 'active' | 'inactive'): Promise<ProfileRecord | null> {
    if (await usePg()) {
      const [row] = await db
        .update(profiles)
        .set({ status })
        .where(eq(profiles.id, id))
        .returning();
      return row ? mapProfile(row) : null;
    }
    const found = demoStore.profiles.find((p) => p.id === id);
    if (!found) return null;
    found.status = status;
    return found;
  },

  async updateProfileRole(
    id: string,
    updates: {
      role: ProfileRecord['role'];
      workerType?: ProfileRecord['workerType'];
      areaCode?: string | null;
    }
  ): Promise<ProfileRecord | null> {
    if (await usePg()) {
      const [row] = await db
        .update(profiles)
        .set({
          role: updates.role,
          workerType: updates.workerType ?? null,
          areaCode: updates.areaCode ?? null,
          ...(updates.role === 'field_worker' ? {} : { supervisorId: null }),
        })
        .where(eq(profiles.id, id))
        .returning();
      return row ? mapProfile(row) : null;
    }
    const found = demoStore.profiles.find((p) => p.id === id);
    if (!found) return null;
    found.role = updates.role;
    found.workerType = updates.workerType ?? null;
    if (updates.areaCode !== undefined) found.areaCode = updates.areaCode;
    if (updates.role !== 'field_worker') found.supervisorId = null;
    return found;
  },

  // ---------------- BENEFICIARIES & CONSENTS ----------------
  async listBeneficiaries(): Promise<BeneficiaryRecord[]> {
    if (await usePg()) {
      const rows = await db.select().from(beneficiaries).orderBy(desc(beneficiaries.createdAt));
      return rows.map(mapBeneficiary);
    }
    return [...demoStore.beneficiaries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listBeneficiariesRegisteredBy(registeredBy: string): Promise<BeneficiaryRecord[]> {
    await this.requirePostgresAvailable();
    const rows = await db
      .select()
      .from(beneficiaries)
      .where(eq(beneficiaries.registeredBy, registeredBy))
      .orderBy(desc(beneficiaries.createdAt));
    return rows.map(mapBeneficiary);
  },

  async listBeneficiariesForArea(areaCode: string): Promise<BeneficiaryRecord[]> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(beneficiaries)
        .where(eq(beneficiaries.areaCode, areaCode))
        .orderBy(desc(beneficiaries.createdAt));
      return rows.map(mapBeneficiary);
    }
    return demoStore.beneficiaries
      .filter((beneficiary) => beneficiary.areaCode === areaCode)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listBeneficiaryLocationsForArea(
    areaCode: string
  ): Promise<Array<{ mandal: string; village: string }>> {
    if (await usePg()) {
      return db
        .selectDistinct({ mandal: beneficiaries.mandal, village: beneficiaries.village })
        .from(beneficiaries)
        .where(eq(beneficiaries.areaCode, areaCode))
        .orderBy(beneficiaries.mandal, beneficiaries.village);
    }
    return demoStore.beneficiaries
      .filter((beneficiary) => beneficiary.areaCode === areaCode)
      .map(({ mandal, village }) => ({ mandal, village }));
  },

  async listBeneficiariesAssignedTo(workerId: string): Promise<BeneficiaryRecord[]> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(beneficiaries)
        .where(eq(beneficiaries.assignedWorkerId, workerId))
        .orderBy(desc(beneficiaries.createdAt));
      return rows.map(mapBeneficiary);
    }
    return demoStore.beneficiaries
      .filter((beneficiary) => beneficiary.assignedWorkerId === workerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findBeneficiaryById(id: string): Promise<BeneficiaryRecord | null> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(beneficiaries)
        .where(eq(beneficiaries.id, id))
        .limit(1);
      return rows[0] ? mapBeneficiary(rows[0]) : null;
    }
    return demoStore.beneficiaries.find((b) => b.id === id) ?? null;
  },

  async findBeneficiaryByProfileId(profileId: string): Promise<BeneficiaryRecord | null> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(beneficiaries)
        .where(eq(beneficiaries.profileId, profileId))
        .limit(1);
      return rows[0] ? mapBeneficiary(rows[0]) : null;
    }
    return demoStore.beneficiaries.find((b) => b.profileId === profileId) ?? null;
  },

  async createBeneficiaryWithConsent(input: {
    registeredBy: string;
    assignedWorkerId: string | null;
    name: string;
    dob: string;
    category: BeneficiaryRecord['category'];
    village: string;
    mandal: string;
    habitationType: BeneficiaryRecord['habitationType'];
    areaCode: string;
    phone: string | null;
    consentGivenBy: string;
    consentPurpose: string;
    consentLanguage: 'te' | 'en';
  }): Promise<{ beneficiary: BeneficiaryRecord; consent: ConsentRecord }> {
    if (await usePg()) {
      return await db.transaction(async (tx) => {
        const [ben] = await tx
          .insert(beneficiaries)
          .values({
            registeredBy: input.registeredBy,
            assignedWorkerId: input.assignedWorkerId,
            name: input.name,
            dob: input.dob,
            category: input.category,
            village: input.village,
            mandal: input.mandal,
            habitationType: input.habitationType,
            areaCode: input.areaCode,
            phone: input.phone,
            registrationStatus: 'pending',
          })
          .returning();

        const [con] = await tx
          .insert(consents)
          .values({
            beneficiaryId: ben.id,
            purpose: input.consentPurpose,
            givenBy: input.consentGivenBy,
            language: input.consentLanguage,
          })
          .returning();

        await tx.insert(auditLogs).values({
          actorId: input.registeredBy,
          action: 'BENEFICIARY_REGISTERED_WITH_CONSENT',
          tableName: 'beneficiaries',
          recordId: ben.id,
        });

        return { beneficiary: mapBeneficiary(ben), consent: mapConsent(con) };
      });
    }

    const now = new Date().toISOString();
    const beneficiary: BeneficiaryRecord = {
      id: newUuid(),
      beneficiaryCode: nextDemoCode(
        'BEN',
        demoStore.beneficiaries.map((existing) => existing.beneficiaryCode)
      ),
      profileId: null,
      registeredBy: input.registeredBy,
      assignedWorkerId: input.assignedWorkerId,
      name: input.name,
      dob: input.dob,
      category: input.category,
      village: input.village,
      mandal: input.mandal,
      habitationType: input.habitationType,
      areaCode: input.areaCode,
      phone: input.phone,
      registrationStatus: 'pending',
      registrationStatusChangedAt: null,
      registrationStatusChangedBy: null,
      createdAt: now,
    };
    demoStore.beneficiaries.push(beneficiary);

    const consent: ConsentRecord = {
      id: newUuid(),
      consentCode: nextDemoCode(
        'CON',
        demoStore.consents.map((existing) => existing.consentCode)
      ),
      beneficiaryId: beneficiary.id,
      purpose: input.consentPurpose,
      givenBy: input.consentGivenBy,
      language: input.consentLanguage,
      givenAt: now,
      withdrawnAt: null,
    };
    demoStore.consents.push(consent);

    demoStore.auditLogs.push({
      id: newUuid(),
      actorId: input.registeredBy,
      action: 'BENEFICIARY_REGISTERED_WITH_CONSENT',
      tableName: 'beneficiaries',
      recordId: beneficiary.id,
      loggedAt: now,
    });

    return { beneficiary, consent };
  },

  async updateBeneficiaryRegistrationStatus(
    beneficiaryId: string,
    status: 'verified' | 'rejected',
    reviewerId: string
  ): Promise<BeneficiaryRecord | null> {
    const changedAt = new Date();
    if (await usePg()) {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ registrationStatus: beneficiaries.registrationStatus })
          .from(beneficiaries)
          .where(eq(beneficiaries.id, beneficiaryId))
          .for('update');
        if (!existing) return null;

        const [updated] = await tx
          .update(beneficiaries)
          .set({
            registrationStatus: status,
            registrationStatusChangedAt: changedAt,
            registrationStatusChangedBy: reviewerId,
          })
          .where(eq(beneficiaries.id, beneficiaryId))
          .returning();
        if (!updated) return null;

        await tx.insert(auditLogs).values({
          actorId: reviewerId,
          action: `BENEFICIARY_STATUS_CHANGED:${existing.registrationStatus}->${status}`,
          tableName: 'beneficiaries',
          recordId: updated.id,
        });
        return mapBeneficiary(updated);
      });
    }

    const record = demoStore.beneficiaries.find((item) => item.id === beneficiaryId);
    if (!record) return null;
    const previousStatus = record.registrationStatus;
    record.registrationStatus = status;
    record.registrationStatusChangedAt = changedAt.toISOString();
    record.registrationStatusChangedBy = reviewerId;
    demoStore.auditLogs.push({
      id: newUuid(),
      actorId: reviewerId,
      action: `BENEFICIARY_STATUS_CHANGED:${previousStatus}->${status}`,
      tableName: 'beneficiaries',
      recordId: record.id,
      loggedAt: changedAt.toISOString(),
    });
    return record;
  },

  async listConsentsForBeneficiary(beneficiaryId: string): Promise<ConsentRecord[]> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(consents)
        .where(eq(consents.beneficiaryId, beneficiaryId))
        .orderBy(desc(consents.givenAt));
      return rows.map(mapConsent);
    }
    return demoStore.consents
      .filter((c) => c.beneficiaryId === beneficiaryId)
      .sort((a, b) => b.givenAt.localeCompare(a.givenAt));
  },

  async listConsentCodesByIds(ids: string[]): Promise<Array<{ id: string; code: string }>> {
    if (ids.length === 0) return [];
    if (await usePg()) {
      return db
        .select({ id: consents.id, code: consents.consentCode })
        .from(consents)
        .where(inArray(consents.id, ids));
    }
    return demoStore.consents
      .filter((consent) => ids.includes(consent.id))
      .map((consent) => ({ id: consent.id, code: consent.consentCode }));
  },

  async findConsentById(consentId: string): Promise<ConsentRecord | null> {
    if (await usePg()) {
      const rows = await db.select().from(consents).where(eq(consents.id, consentId)).limit(1);
      return rows[0] ? mapConsent(rows[0]) : null;
    }
    return demoStore.consents.find((c) => c.id === consentId) ?? null;
  },

  async withdrawConsent(consentId: string): Promise<ConsentRecord | null> {
    if (await usePg()) {
      const [row] = await db
        .update(consents)
        .set({ withdrawnAt: new Date() })
        .where(eq(consents.id, consentId))
        .returning();
      return row ? mapConsent(row) : null;
    }
    const found = demoStore.consents.find((c) => c.id === consentId);
    if (!found) return null;
    found.withdrawnAt = new Date().toISOString();
    return found;
  },

  // ---------------- PREGNANCIES & ANC VISITS ----------------
  async listPregnancies(beneficiaryIds?: string[]): Promise<PregnancyRecord[]> {
    if (await usePg()) {
      const rows =
        beneficiaryIds && beneficiaryIds.length > 0
          ? await db
              .select()
              .from(pregnancies)
              .where(inArray(pregnancies.beneficiaryId, beneficiaryIds))
              .orderBy(desc(pregnancies.createdAt))
          : beneficiaryIds && beneficiaryIds.length === 0
            ? []
            : await db.select().from(pregnancies).orderBy(desc(pregnancies.createdAt));
      return rows.map(mapPregnancy);
    }
    if (beneficiaryIds) {
      const idSet = new Set(beneficiaryIds);
      return demoStore.pregnancies.filter((p) => idSet.has(p.beneficiaryId));
    }
    return [...demoStore.pregnancies];
  },

  async findPregnancyById(id: string): Promise<PregnancyRecord | null> {
    if (await usePg()) {
      const rows = await db.select().from(pregnancies).where(eq(pregnancies.id, id)).limit(1);
      return rows[0] ? mapPregnancy(rows[0]) : null;
    }
    return demoStore.pregnancies.find((p) => p.id === id) ?? null;
  },

  async createPregnancy(input: {
    beneficiaryId: string;
    lmpDate: string;
    edd: string;
    gravida: number;
  }): Promise<PregnancyRecord> {
    if (await usePg()) {
      const [row] = await db
        .insert(pregnancies)
        .values({
          beneficiaryId: input.beneficiaryId,
          lmpDate: input.lmpDate,
          edd: input.edd,
          gravida: input.gravida,
          status: 'active',
          riskFlag: false,
        })
        .returning();
      return mapPregnancy(row);
    }
    const record: PregnancyRecord = {
      id: newUuid(),
      beneficiaryId: input.beneficiaryId,
      lmpDate: input.lmpDate,
      edd: input.edd,
      gravida: input.gravida,
      status: 'active',
      riskFlag: false,
      riskReason: null,
      createdAt: new Date().toISOString(),
    };
    demoStore.pregnancies.push(record);
    return record;
  },

  async updatePregnancyRiskFlag(
    id: string,
    riskFlag: boolean,
    riskReason: string | null
  ): Promise<PregnancyRecord | null> {
    if (await usePg()) {
      const [row] = await db
        .update(pregnancies)
        .set({ riskFlag, riskReason })
        .where(eq(pregnancies.id, id))
        .returning();
      return row ? mapPregnancy(row) : null;
    }
    const found = demoStore.pregnancies.find((p) => p.id === id);
    if (!found) return null;
    found.riskFlag = riskFlag;
    found.riskReason = riskReason;
    return found;
  },

  async listAncVisits(pregnancyIds?: string[]): Promise<AncVisitRecord[]> {
    if (await usePg()) {
      const rows =
        pregnancyIds && pregnancyIds.length > 0
          ? await db
              .select()
              .from(ancVisits)
              .where(inArray(ancVisits.pregnancyId, pregnancyIds))
              .orderBy(ancVisits.dueDate)
          : pregnancyIds && pregnancyIds.length === 0
            ? []
            : await db.select().from(ancVisits).orderBy(ancVisits.dueDate);
      return rows.map(mapAncVisit);
    }
    const list = pregnancyIds
      ? demoStore.ancVisits.filter((v) => pregnancyIds.includes(v.pregnancyId))
      : [...demoStore.ancVisits];
    return list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  },

  async createAncVisit(input: {
    pregnancyId: string;
    dueDate: string;
    visitDate: string | null;
    status: 'scheduled' | 'completed' | 'missed';
    hbValue: number | null;
    bpSystolic: number | null;
    bpDiastolic: number | null;
    weightKg: number | null;
    ifaGiven: boolean;
    recordedBy: string;
  }): Promise<AncVisitRecord> {
    if (await usePg()) {
      const [row] = await db
        .insert(ancVisits)
        .values({
          pregnancyId: input.pregnancyId,
          dueDate: input.dueDate,
          visitDate: input.visitDate,
          status: input.status,
          hbValue: input.hbValue !== null ? String(input.hbValue) : null,
          bpSystolic: input.bpSystolic,
          bpDiastolic: input.bpDiastolic,
          weightKg: input.weightKg !== null ? String(input.weightKg) : null,
          ifaGiven: input.ifaGiven,
          recordedBy: input.recordedBy,
        })
        .returning();
      return mapAncVisit(row);
    }
    const record: AncVisitRecord = {
      id: newUuid(),
      ...input,
    };
    demoStore.ancVisits.push(record);
    return record;
  },

  // ---------------- CHILDREN & GROWTH RECORDS ----------------
  async listChildren(motherIds?: string[]): Promise<ChildRecord[]> {
    if (await usePg()) {
      const rows =
        motherIds && motherIds.length > 0
          ? await db.select().from(children).where(inArray(children.motherId, motherIds))
          : motherIds && motherIds.length === 0
            ? []
            : await db.select().from(children);
      return rows.map(mapChild);
    }
    if (motherIds) {
      const set = new Set(motherIds);
      return demoStore.children.filter((c) => set.has(c.motherId));
    }
    return [...demoStore.children];
  },

  async findChildById(id: string): Promise<ChildRecord | null> {
    if (await usePg()) {
      const rows = await db.select().from(children).where(eq(children.id, id)).limit(1);
      return rows[0] ? mapChild(rows[0]) : null;
    }
    return demoStore.children.find((c) => c.id === id) ?? null;
  },

  async createChild(input: Omit<ChildRecord, 'id'>): Promise<ChildRecord> {
    if (await usePg()) {
      const [row] = await db.insert(children).values(input).returning();
      return mapChild(row);
    }
    const record: ChildRecord = { id: newUuid(), ...input };
    demoStore.children.push(record);
    return record;
  },

  async listGrowthRecords(childIds?: string[]): Promise<GrowthRecord[]> {
    if (await usePg()) {
      const rows =
        childIds && childIds.length > 0
          ? await db
              .select()
              .from(growthRecords)
              .where(inArray(growthRecords.childId, childIds))
              .orderBy(growthRecords.measuredOn)
          : childIds && childIds.length === 0
            ? []
            : await db.select().from(growthRecords).orderBy(growthRecords.measuredOn);
      return rows.map(mapGrowth);
    }
    const list = childIds
      ? demoStore.growthRecords.filter((g) => childIds.includes(g.childId))
      : [...demoStore.growthRecords];
    return list.sort((a, b) => a.measuredOn.localeCompare(b.measuredOn));
  },

  async createGrowthRecord(input: Omit<GrowthRecord, 'id'>): Promise<GrowthRecord> {
    if (await usePg()) {
      const [row] = await db
        .insert(growthRecords)
        .values({
          childId: input.childId,
          measuredOn: input.measuredOn,
          weightKg: String(input.weightKg),
          heightCm: String(input.heightCm),
          muacCm: input.muacCm !== null ? String(input.muacCm) : null,
          flag: input.flag,
          recordedBy: input.recordedBy,
        })
        .returning();
      return mapGrowth(row);
    }
    const record: GrowthRecord = { id: newUuid(), ...input };
    demoStore.growthRecords.push(record);
    return record;
  },

  // ---------------- SCHEMES ----------------
  async listSchemes(): Promise<SchemeRecord[]> {
    if (await usePg()) {
      const rows = await db.select().from(schemes).orderBy(schemes.nameEn);
      return rows.map(mapScheme);
    }
    return [...demoStore.schemes];
  },

  async createScheme(input: Omit<SchemeRecord, 'id'>): Promise<SchemeRecord> {
    if (await usePg()) {
      const [row] = await db.insert(schemes).values(input).returning();
      return mapScheme(row);
    }
    const record: SchemeRecord = { id: newUuid(), ...input };
    demoStore.schemes.push(record);
    return record;
  },

  async updateScheme(id: string, input: Partial<Omit<SchemeRecord, 'id'>>): Promise<SchemeRecord | null> {
    if (await usePg()) {
      const [row] = await db.update(schemes).set(input).where(eq(schemes.id, id)).returning();
      return row ? mapScheme(row) : null;
    }
    const found = demoStore.schemes.find((s) => s.id === id);
    if (!found) return null;
    Object.assign(found, input);
    return found;
  },

  async deleteScheme(id: string): Promise<boolean> {
    if (await usePg()) {
      const rows = await db.delete(schemes).where(eq(schemes.id, id)).returning();
      return rows.length > 0;
    }
    const idx = demoStore.schemes.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    demoStore.schemes.splice(idx, 1);
    return true;
  },

  // ---------------- REFERRALS ----------------
  async listReferrals(beneficiaryIds?: string[]): Promise<ReferralRecord[]> {
    if (await usePg()) {
      const rows =
        beneficiaryIds && beneficiaryIds.length > 0
          ? await db
              .select()
              .from(referrals)
              .where(inArray(referrals.beneficiaryId, beneficiaryIds))
              .orderBy(desc(referrals.createdAt))
          : beneficiaryIds && beneficiaryIds.length === 0
            ? []
            : await db.select().from(referrals).orderBy(desc(referrals.createdAt));
      return rows.map(mapReferral);
    }
    const list = beneficiaryIds
      ? demoStore.referrals.filter((r) => beneficiaryIds.includes(r.beneficiaryId))
      : [...demoStore.referrals];
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findReferralById(id: string): Promise<ReferralRecord | null> {
    if (await usePg()) {
      const rows = await db.select().from(referrals).where(eq(referrals.id, id)).limit(1);
      return rows[0] ? mapReferral(rows[0]) : null;
    }
    return demoStore.referrals.find((r) => r.id === id) ?? null;
  },

  async createReferral(input: {
    beneficiaryId: string;
    source: ReferralRecord['source'];
    reason: string;
    assignedTo: string | null;
  }): Promise<ReferralRecord> {
    if (await usePg()) {
      const [row] = await db
        .insert(referrals)
        .values({
          beneficiaryId: input.beneficiaryId,
          source: input.source,
          reason: input.reason,
          assignedTo: input.assignedTo,
          status: input.assignedTo ? 'assigned' : 'open',
        })
        .returning();
      return mapReferral(row);
    }
    const record: ReferralRecord = {
      id: newUuid(),
      beneficiaryId: input.beneficiaryId,
      source: input.source,
      reason: input.reason,
      assignedTo: input.assignedTo,
      status: input.assignedTo ? 'assigned' : 'open',
      createdAt: new Date().toISOString(),
      closedAt: null,
    };
    demoStore.referrals.push(record);
    return record;
  },

  async updateReferral(
    id: string,
    updates: { status: ReferralRecord['status']; assignedTo?: string | null }
  ): Promise<ReferralRecord | null> {
    const closedAt = updates.status === 'closed' ? new Date() : null;
    if (await usePg()) {
      const [row] = await db
        .update(referrals)
        .set({
          status: updates.status,
          ...(updates.assignedTo !== undefined ? { assignedTo: updates.assignedTo } : {}),
          closedAt,
        })
        .where(eq(referrals.id, id))
        .returning();
      return row ? mapReferral(row) : null;
    }
    const found = demoStore.referrals.find((r) => r.id === id);
    if (!found) return null;
    found.status = updates.status;
    if (updates.assignedTo !== undefined) found.assignedTo = updates.assignedTo;
    found.closedAt = closedAt ? closedAt.toISOString() : null;
    return found;
  },

  // ---------------- AUDIT LOGS ----------------
  async recordAudit(input: {
    actorId: string;
    action: string;
    tableName: string;
    recordId?: string | null;
  }): Promise<void> {
    try {
      if (await usePg()) {
        await db.insert(auditLogs).values({
          actorId: input.actorId,
          action: input.action,
          tableName: input.tableName,
          recordId: input.recordId ?? null,
        });
        return;
      }
      demoStore.auditLogs.push({
        id: newUuid(),
        actorId: input.actorId,
        action: input.action,
        tableName: input.tableName,
        recordId: input.recordId ?? null,
        loggedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Audit log write failed:', error);
    }
  },

  async listAuditLogs(limit = 100): Promise<AuditLogRecord[]> {
    if (await usePg()) {
      const rows = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.loggedAt))
        .limit(limit);
      return rows.map(mapAuditLog);
    }
    return [...demoStore.auditLogs]
      .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))
      .slice(0, limit);
  },
};
