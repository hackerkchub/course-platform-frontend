export const APPROVED_BUSINESS_IDENTITY = {
  brandName: 'Vidyarthiwala',
  alternateName: 'Vidyarthiwala by Softmaxs Solution LLP',
  parentOrganizationName: 'Softmaxs Solution LLP',
  parentOrganizationUrl: 'https://softmaxs.com',
  addressLocality: 'Indore',
  addressRegion: 'Madhya Pradesh',
  addressCountry: 'IN',
  operatingOfficeSummary:
    'Operating office in Indore, Madhya Pradesh, India. Admissions, counseling, and learner support are conducted online.',
  approvedSameAs: [
    'https://www.linkedin.com/company/vidyarthiwala-live',
    'https://www.instagram.com/vidyarthiwala.live/',
  ] as const,
} as const;

export interface OrganizationSchemaInput {
  siteUrl: string;
  description?: string | null;
  contactPhone?: string | null;
  supportEmail?: string | null;
}

export function buildPostalAddressSchema(): Record<string, string> {
  return {
    '@type': 'PostalAddress',
    addressLocality: APPROVED_BUSINESS_IDENTITY.addressLocality,
    addressRegion: APPROVED_BUSINESS_IDENTITY.addressRegion,
    addressCountry: APPROVED_BUSINESS_IDENTITY.addressCountry,
  };
}

export function buildContactPointSchema(
  siteUrl: string,
  contactPhone?: string | null,
  supportEmail?: string | null
): Record<string, string> | undefined {
  const telephone = typeof contactPhone === 'string' ? contactPhone.trim() : '';
  const email = typeof supportEmail === 'string' ? supportEmail.trim() : '';

  if (!telephone && !email) {
    return undefined;
  }

  return {
    '@type': 'ContactPoint',
    contactType: 'admissions and student support',
    url: `${siteUrl}/contact`,
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
  };
}

export function buildOrganizationSchema({
  siteUrl,
  description,
  contactPhone,
  supportEmail,
}: OrganizationSchemaInput): Record<string, unknown> {
  const cleanDescription =
    (typeof description === 'string' ? description.trim() : '') ||
    'Vidyarthiwala — Seekho. Badho. Modern technology education and project-based engineering courses.';
  const contactPoint = buildContactPointSchema(siteUrl, contactPhone, supportEmail);

  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'EducationalOrganization'],
    name: APPROVED_BUSINESS_IDENTITY.brandName,
    alternateName: APPROVED_BUSINESS_IDENTITY.alternateName,
    url: siteUrl,
    logo: `${siteUrl}/brand/vidyarthiwala-mark.png`,
    description: cleanDescription,
    parentOrganization: {
      '@type': 'Organization',
      name: APPROVED_BUSINESS_IDENTITY.parentOrganizationName,
      url: APPROVED_BUSINESS_IDENTITY.parentOrganizationUrl,
    },
    sameAs: [...APPROVED_BUSINESS_IDENTITY.approvedSameAs],
    address: buildPostalAddressSchema(),
    ...(contactPoint ? { contactPoint } : {}),
  };
}
