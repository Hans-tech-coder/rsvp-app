'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { RegistryGift } from '@/types';
import { paths } from '@/lib/eventPaths';
import { updateTag } from 'next/cache';
import { readRegistryGifts, registryGiftsTag } from '@/lib/registryGifts';

export async function claimGift(
  eventId: string,
  giftId: string,
  formData: {
    fullName: string;
    email: string;
    message?: string;
  }
) {
  try {
    const giftRef = getAdminDb().doc(paths.registryGift(eventId, giftId));
    // Create a new reference for the selection
    const selectionRef = getAdminDb().collection(paths.giftSelections(eventId)).doc();

    await getAdminDb().runTransaction(async (transaction) => {
      const [giftDoc, event] = await transaction.getAll(giftRef, getAdminDb().doc(paths.event(eventId)));

      if (!giftDoc.exists) {
        throw new Error('Gift not found');
      }

      const giftData = giftDoc.data() as RegistryGift;

      if (giftData.isFull || giftData.currentCount >= giftData.maxCount) {
        throw new Error('This gift has already been fully claimed.');
      }

      // The public demo saves nothing a visitor types and its gifts never run out (same as submitRsvp).
      if (event.get('demo') === true) return;

      const newClaimCount = giftData.currentCount + 1;
      const isNowFull = newClaimCount >= giftData.maxCount;

      // Update the gift document atomically
      transaction.update(giftRef, {
        currentCount: newClaimCount,
        isFull: isNowFull,
      });

      // Create the selection document
      transaction.set(selectionRef, {
        giftId: giftId,
        giftName: giftData.name, // Copy name for easy table display
        fullName: formData.fullName,
        email: formData.email,
        message: formData.message || '',
        selectedAt: FieldValue.serverTimestamp(),
      });
    });

    updateTag(registryGiftsTag(eventId));
    return { success: true };
  } catch (error: any) {
    // The guest page shows its own (editable) wording for each code.
    const code: 'notFound' | 'full' | 'failed' = error.message === 'Gift not found' ? 'notFound'
      : error.message === 'This gift has already been fully claimed.' ? 'full'
      : 'failed';
    // The guest's list was stale; the next read fetches the gifts again.
    if (code !== 'failed') updateTag(registryGiftsTag(eventId));
    return { success: false, code, error: error.message || 'Failed to claim gift' };
  }
}

/** The guest registry list (cached; see src/lib/registryGifts.ts). */
export async function getRegistryGifts(eventId: string) {
  try {
    return await readRegistryGifts(eventId);
  } catch (error) {
    console.error('Failed to fetch registry gifts:', error);
    return [];
  }
}
