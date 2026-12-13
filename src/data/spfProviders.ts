export interface SpfProvider {
  id: string;
  name: string;
  category: 'Workspace' | 'Marketing' | 'Transactional' | 'CRM & Support' | 'E-commerce';
  include: string;
  estimatedLookups: number;
  notes?: string;
}

export const SPF_PROVIDERS: SpfProvider[] = [
  {
    id: 'google-workspace',
    name: 'Google Workspace',
    category: 'Workspace',
    include: 'include:_spf.google.com',
    estimatedLookups: 4,
  },
  {
    id: 'microsoft-365',
    name: 'Microsoft 365 (Exchange Online)',
    category: 'Workspace',
    include: 'include:spf.protection.outlook.com',
    estimatedLookups: 2,
  },
  {
    id: 'zoho-mail',
    name: 'Zoho Mail (US)',
    category: 'Workspace',
    include: 'include:zoho.com',
    estimatedLookups: 2,
  },
  {
    id: 'proton-mail',
    name: 'Proton Mail',
    category: 'Workspace',
    include: 'include:_spf.protonmail.ch',
    estimatedLookups: 1,
  },
  {
    id: 'fastmail',
    name: 'Fastmail',
    category: 'Workspace',
    include: 'include:spf.messagingengine.com',
    estimatedLookups: 1,
  },
  {
    id: 'shopify',
    name: 'Shopify',
    category: 'E-commerce',
    include: 'include:shops.shopify.com',
    estimatedLookups: 1,
  },
  {
    id: 'klaviyo',
    name: 'Klaviyo',
    category: 'Marketing',
    include: 'include:klaviyo.com',
    estimatedLookups: 2,
    notes: 'Usually paired with a dedicated sending subdomain in Klaviyo.',
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    category: 'Marketing',
    include: 'include:servers.mcsv.net',
    estimatedLookups: 1,
  },
  {
    id: 'brevo',
    name: 'Brevo (Sendinblue)',
    category: 'Marketing',
    include: 'include:spf.brevo.com',
    estimatedLookups: 2,
  },
  {
    id: 'activecampaign',
    name: 'ActiveCampaign',
    category: 'Marketing',
    include: 'include:emsd1.com',
    estimatedLookups: 1,
  },
  {
    id: 'sendgrid',
    name: 'SendGrid',
    category: 'Transactional',
    include: 'include:sendgrid.net',
    estimatedLookups: 1,
  },
  {
    id: 'postmark',
    name: 'Postmark',
    category: 'Transactional',
    include: 'include:spf.mtasv.net',
    estimatedLookups: 1,
  },
  {
    id: 'amazon-ses',
    name: 'Amazon SES',
    category: 'Transactional',
    include: 'include:amazonses.com',
    estimatedLookups: 1,
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    category: 'CRM & Support',
    include: 'include:spf.hubspotemail.net',
    estimatedLookups: 2,
  },
  {
    id: 'zendesk',
    name: 'Zendesk',
    category: 'CRM & Support',
    include: 'include:mail.zendesk.com',
    estimatedLookups: 2,
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    category: 'CRM & Support',
    include: 'include:_spf.salesforce.com',
    estimatedLookups: 3,
  },
];
