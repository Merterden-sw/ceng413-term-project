import { REQUIREMENT_STATUS } from './requirementStatuses.js'

export const initialProjects = [
  {
    id: 'project-customer-portal',
    name: 'Customer Portal',
    key: 'CP',
    description: 'A self-service portal for customers and support teams.',
    status: 'active',
    updatedAt: '2026-12-10',
  },
  {
    id: 'project-mobile-banking',
    name: 'Mobile Banking App',
    key: 'MBA',
    description: 'Mobile banking experiences for iOS and Android.',
    status: 'active',
    updatedAt: '2026-12-08',
  },
  {
    id: 'project-analytics',
    name: 'Analytics Platform',
    key: 'ANL',
    description: 'Product analytics, reporting, and data exports.',
    status: 'active',
    updatedAt: '2026-12-05',
  },
  {
    id: 'project-partner-api',
    name: 'Partner API',
    key: 'API',
    description: 'Public APIs and tools for integration partners.',
    status: 'archived',
    updatedAt: '2026-11-18',
  },
]

export const initialEpics = [
  {
    id: 'epic-customer-onboarding',
    title: 'Customer onboarding',
    projectId: 'project-customer-portal',
    description: 'Help new customers set up their accounts with confidence.',
    priority: 'High',
    status: 'active',
  },
  {
    id: 'epic-account-security',
    title: 'Account security',
    projectId: 'project-mobile-banking',
    description: 'Strengthen authentication and account protection.',
    priority: 'Critical',
    status: 'active',
  },
  {
    id: 'epic-reporting',
    title: 'Self-service reporting',
    projectId: 'project-analytics',
    description: 'Give teams flexible ways to explore product data.',
    priority: 'Medium',
    status: 'active',
  },
  {
    id: 'epic-api-lifecycle',
    title: 'API lifecycle management',
    projectId: 'project-partner-api',
    description: 'Document and manage partner API versions.',
    priority: 'Low',
    status: 'active',
  },
]

export const initialRequirements = [
  {
    id: 'req-customer-profile',
    title: 'Customers can update their profile details',
    description: 'Customers need to manage their contact information from the portal.',
    projectId: 'project-customer-portal',
    epicId: 'epic-customer-onboarding',
    priority: 'Medium',
    status: REQUIREMENT_STATUS.WAITING_FOR_TESTS,
    acceptanceCriteria: [
      {
        id: 'criterion-customer-profile-1',
        requirementId: 'req-customer-profile',
        description: 'The profile form displays the customer’s current contact details.',
      },
      {
        id: 'criterion-customer-profile-2',
        requirementId: 'req-customer-profile',
        description: 'A valid change is saved and confirmed to the customer.',
      },
    ],
  },
  {
    id: 'req-biometric-login',
    title: 'Customers can sign in with biometrics',
    description: 'Mobile customers can use a supported biometric method for sign-in.',
    projectId: 'project-mobile-banking',
    epicId: 'epic-account-security',
    priority: 'High',
    status: REQUIREMENT_STATUS.VERIFIED,
    acceptanceCriteria: [
      {
        id: 'criterion-biometric-login-1',
        requirementId: 'req-biometric-login',
        description: 'The app offers biometric sign-in after the customer enables it.',
      },
    ],
  },
]
