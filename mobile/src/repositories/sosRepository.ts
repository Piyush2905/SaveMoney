import { dbGetAll, dbRun } from '../db/client';
import { SosContact } from '../types/models';
import { nowIso } from '../utils/date';
import { createId } from '../utils/id';
import { fromDbBoolean, toDbBoolean } from './helpers';

type SosContactRow = {
  id: string;
  user_id: string;
  name: string;
  phone_number: string | null;
  email_to_sms_address: string | null;
  relationship: string | null;
  is_primary: number;
  created_at: string;
  updated_at: string;
};

const mapContact = (row: SosContactRow): SosContact => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  phoneNumber: row.phone_number,
  emailToSmsAddress: row.email_to_sms_address,
  relationship: row.relationship,
  isPrimary: fromDbBoolean(row.is_primary),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface SosContactInput {
  name: string;
  phoneNumber?: string | null;
  emailToSmsAddress?: string | null;
  relationship?: string | null;
  isPrimary?: boolean;
}

export const sosRepository = {
  async listByUserId(userId: string) {
    const rows = await dbGetAll<SosContactRow>(
      'SELECT * FROM sos_contacts WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC',
      [userId]
    );
    return rows.map(mapContact);
  },

  async create(userId: string, input: SosContactInput) {
    const now = nowIso();
    const id = createId();

    if (input.isPrimary) {
      await dbRun('UPDATE sos_contacts SET is_primary = 0 WHERE user_id = ?', [userId]);
    }

    await dbRun(
      `INSERT INTO sos_contacts (
        id, user_id, name, phone_number, email_to_sms_address, relationship, is_primary, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        input.name,
        input.phoneNumber ?? null,
        input.emailToSmsAddress ?? null,
        input.relationship ?? null,
        toDbBoolean(input.isPrimary ?? false),
        now,
        now,
      ]
    );

    return this.listByUserId(userId);
  },

  async update(id: string, userId: string, input: Partial<SosContactInput>) {
    const contacts = await this.listByUserId(userId);
    const current = contacts.find((contact) => contact.id === id);
    if (!current) {
      throw new Error('SOS contact not found.');
    }

    if (input.isPrimary) {
      await dbRun('UPDATE sos_contacts SET is_primary = 0 WHERE user_id = ?', [userId]);
    }

    await dbRun(
      `UPDATE sos_contacts
       SET name = ?, phone_number = ?, email_to_sms_address = ?, relationship = ?, is_primary = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        input.name ?? current.name,
        input.phoneNumber ?? current.phoneNumber ?? null,
        input.emailToSmsAddress ?? current.emailToSmsAddress ?? null,
        input.relationship ?? current.relationship ?? null,
        toDbBoolean(input.isPrimary ?? current.isPrimary),
        nowIso(),
        id,
        userId,
      ]
    );

    return this.listByUserId(userId);
  },

  async remove(id: string, userId: string) {
    await dbRun('DELETE FROM sos_contacts WHERE id = ? AND user_id = ?', [id, userId]);
    return this.listByUserId(userId);
  },

  async clearByUserId(userId: string) {
    await dbRun('DELETE FROM sos_contacts WHERE user_id = ?', [userId]);
  },
};
