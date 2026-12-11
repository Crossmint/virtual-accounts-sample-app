import "server-only";

import { placeholderPng } from "./placeholder-image";

/**
 * A dummy identity for staging, sent with KYC data sharing
 * (PUT /2025-06-09/users/{userLocator}). Do not use dummy data in production:
 * send the identity your own KYC provider verified, or use Crossmint's hosted
 * KYC.
 *
 * EUR virtual accounts are only open to residents of the EU/EEA, so the
 * identity is a Spanish resident. Full onramp KYC, which a virtual account
 * needs, also asks for an ID and a selfie: see kycDocuments.
 */
export function kycUserBody(email: string) {
  const now = new Date().toISOString();
  return {
    userDetails: {
      firstName: "Ana",
      lastName: "García",
      dateOfBirth: "1990-01-15",
      countryOfResidence: "ES",
    },
    kycData: {
      nationality: "ES",
      // the login email, so the KYC record and the account belong together
      email,
      phoneNumber: "+34600000000",
      addressOfResidence: {
        line1: "Calle Mayor 1",
        city: "Madrid",
        stateOrRegion: "Madrid",
        postalCode: "28013",
      },
      identityDocument: {
        type: "id",
        number: "12345678Z",
        issuingCountryCode: "ES",
      },
      ipAddresses: [],
    },
    // staging rejects timestamps older than one year, so always send "now"
    verificationHistory: {
      idVerificationTimestamp: now,
      livenessVerificationTimestamp: now,
    },
    dueDiligence: {
      employmentStatus: "full-time",
      sourceOfFunds: "salary-disbursement",
      industry: "financial-institution",
      // estimatedYearlyIncome is accepted for US residents only
      expectedYearlyTxVolume: "volume-0-25k",
    },
  };
}

let documents: { documentType: string; data: string }[] | null = null;

/**
 * Placeholder images for the documents full onramp KYC asks for, uploaded with
 * POST /2025-06-09/documents. Staging verifies them; production needs real
 * documents from your KYC provider.
 */
export function kycDocuments() {
  documents ??= [
    { documentType: "id-passport", data: placeholderPng(400, 300, 1) },
    { documentType: "selfie-front", data: placeholderPng(400, 400, 2) },
  ];
  return documents;
}
