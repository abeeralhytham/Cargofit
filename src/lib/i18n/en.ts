export const en = {
  common: {
    comingSoon: 'Coming soon',
    openSample: 'Open sample details',
    openSampleShipment: 'Open sample shipment',
    sampleId: 'Sample id',
  },
  preview: {
    notice: 'Supabase is not configured — preview mode',
    banner: 'Preview mode — not connected',
    asCustomer: 'Preview as Customer',
    asCarrier: 'Preview as Carrier',
    userName: 'Preview User',
  },
  auth: {
    loginTitle: 'Sign in',
    loginSubtitle: 'Post a shipment, or carry one.',
    registerTitle: 'Create account',
    email: 'Email',
    password: 'Password',
    fullName: 'Full name',
    phone: 'Phone',
    role: 'Account type',
    customer: 'Customer',
    carrier: 'Carrier',
    signIn: 'Sign in',
    createAccount: 'Create account',
    needAccount: 'New here? Create an account',
    haveAccount: 'Already have an account? Sign in',
    signOut: 'Sign out',
    missingLogin: 'Enter your email and password.',
    missingRegister: 'Enter your name, phone, email, and password.',
    checkEmail: 'Check your email to confirm your account.',
    suspended: 'Your account is suspended',
    adminBlocked: 'Admins use the web dashboard',
    profileError: 'We could not load your profile.',
  },
  tabs: {
    home: 'Home',
    requests: 'Requests',
    newRequest: 'New Request',
    profile: 'Profile',
    trips: 'Trips',
    browse: 'Browse',
    offers: 'Offers',
    vehicles: 'Vehicles',
  },
  profile: {
    title: 'Profile',
    email: 'Email',
    phone: 'Phone',
  },
  customer: {
    homeHello: 'Hello',
    homeAreaLabel: 'Shipping in',
    homeArea: 'Riyadh',
    newRequestCard: 'New request',
    newRequestCardHint: 'Post a partial load',
    offersCard: 'Offers',
    offersCardHint: 'Prices and status',
    currentShipment: 'Current shipment',
    offers: 'offers',
    requestIdLabel: 'ID',
    currencyCode: 'SAR',
    routeArrow: '→',
    created: 'Created',
    estimated: 'Estimated',
    packageOne: 'package',
    packageMany: 'packages',
    requestsTitle: 'My requests',
    requestsHint: 'Shipment requests you post will be listed here.',
    filterAll: 'All',
    pickupLabel: 'Pickup',
    destinationLabel: 'Destination',
    preferredPickupLabel: 'Preferred pickup',
    offersLabel: 'Offers',
    offerOne: 'offer',
    loadingRequests: 'Loading your requests',
    emptyTitle: 'No shipment requests',
    emptyMessage: 'When you post a shipment, it will show up here.',
    createRequest: 'Create a shipment request',
    filteredEmptyTitle: 'No requests in this status',
    filteredEmptyMessage: 'Try another status, or show every request.',
    showAllRequests: 'Show all',
    requestsErrorTitle: 'Could not load requests',
    requestsErrorMessage: 'Check your connection and try again.',
    retry: 'Try again',
    newRequestTitle: 'New request',
    newRequestHint: 'Add the pickup, the destination, and every package in the shipment.',
    requestDetailsTitle: 'Request',
    requestDetailsHint: 'Packages, offers, and tracking will be shown here.',
    requestNumber: 'Request number',
    addressLabel: 'Address',
    packagesTitle: 'Packages',
    dimensionsLabel: 'Dimensions',
    weightLabel: 'Weight',
    volumeLabel: 'Volume',
    totalWeight: 'Total weight',
    totalVolume: 'Total volume',
    quantityLabel: 'Quantity',
    noPackages: 'No packages on this request.',
    editRequest: 'Edit request',
    saveRequest: 'Save changes',
    discardEdit: 'Discard',
    reopenRequest: 'Reopen request',
    cancelRequest: 'Cancel request',
    editLocked: 'Reopen the request before you can edit it.',
    reopenConfirmTitle: 'Reopen this request?',
    reopenConfirmMessage: 'Pending offers will be rejected and the request will return to Open.',
    reopenConfirm: 'Reopen',
    cancelConfirmTitle: 'Cancel this request?',
    cancelFreeMessage: 'This cancellation is free. It is more than 24 hours before the preferred pickup.',
    cancelLateMessage: 'This is within 24 hours of the preferred pickup. It will be recorded as a late cancellation.',
    cancelBlocked: 'This shipment can no longer be cancelled. Pickup has already started.',
    keepRequest: 'Keep request',
    confirmCancel: 'Cancel request',
    lateCancellationRecord: 'Recorded as a late cancellation.',
    freeCancellationRecord: 'Cancelled with no fee.',
    notFoundTitle: 'Request not found',
    notFoundMessage: 'This request is not on your account.',
    editMissing: 'Enter the pickup and destination city and address.',
    editSameAddress: 'Pickup and destination must be different.',
    editInvalidDate: 'Use a pickup date of today or later, as YYYY-MM-DD.',
    editOnlyOpen: 'Only an open request can be edited.',
    reopenOnlyOffered: 'Only an offered request can be reopened.',
    requestMissing: 'Request not found.',
    changesSaved: 'Changes saved.',
    requestReopened: 'Request reopened. You can edit it now.',
    requestCancelled: 'Request cancelled.',
    dateHint: 'YYYY-MM-DD',
    datePickerHint: 'Choose today or a later day.',
    fieldRequired: 'Enter this field.',
    cityLabel: 'City',
    descriptionLabel: 'Description',
    descriptionRequired: 'Enter a description of this package.',
    lengthLabel: 'Length (cm)',
    widthLabel: 'Width (cm)',
    heightLabel: 'Height (cm)',
    weightKgLabel: 'Weight (kg)',
    lengthInvalid: 'Enter a length greater than 0.',
    widthInvalid: 'Enter a width greater than 0.',
    heightInvalid: 'Enter a height greater than 0.',
    weightInvalid: 'Enter a weight greater than 0.',
    quantityInvalid: 'Enter a whole number of 1 or more.',
    packageHeading: 'Package',
    addPackage: 'Add a package',
    removePackage: 'Remove package',
    submitRequest: 'Post request',
    savingRequest: 'Posting request',
    requestPosted: 'Request posted.',
    viewPostedRequest: 'View request',
    packagesRequired: 'Add at least one package before you post.',
    packageSizeInvalid: 'Enter a length, width, and height greater than 0.',
    noPackagesTitle: 'No packages yet',
    noPackagesMessage: 'Add a package to describe what you are shipping.',
    packagesSaveFailed:
      'The request was saved, but the packages were not. Your details are still on this screen. Post again to attach the packages.',
    packagesRetryHint: 'This request is already saved. Posting again only adds the packages.',
    requestSaveFailed: 'The request could not be posted. Try again.',
    createUnconfirmed:
      'The request may have been saved, but its number did not come back. Check My Requests before you post again.',
  },
  carrier: {
    tripsTitle: 'My trips',
    tripsHint: 'Trips you publish will be listed here.',
    browseTitle: 'Browse requests',
    browseHint: 'Requests that fit a trip you choose will be listed here.',
    offersTitle: 'My offers',
    offersHint: 'Offers you send will be listed here.',
    vehiclesTitle: 'My vehicles',
    vehiclesHint: 'Vehicles you register will be listed here.',
    tripDetailsTitle: 'Trip',
    tripDetailsHint: 'This trip and its offers will be shown here.',
    shipmentTitle: 'Shipment',
    shipmentHint: 'Status history and the next status update will go here.',
  },
  status: {
    request: {
      open: 'Open',
      offered: 'Offered',
      confirmed: 'Confirmed',
      picked_up: 'Picked up',
      in_transit: 'In transit',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    },
    offer: {
      pending: 'Pending',
      accepted: 'Accepted',
      rejected: 'Rejected',
      withdrawn: 'Withdrawn',
    },
    trip: {
      active: 'Active',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
    account: {
      active: 'Active',
      suspended: 'Suspended',
    },
    role: {
      customer: 'Customer',
      carrier: 'Carrier',
      admin: 'Admin',
    },
    dimension: {
      manual: 'Manual',
      estimated: 'Estimated',
    },
  },
} as const

/** Maps stored error codes from request actions to English copy. */
export function requestErrorText(message: string): string {
  switch (message) {
    case 'missing':
      return en.customer.editMissing
    case 'same_address':
      return en.customer.editSameAddress
    case 'invalid_date':
      return en.customer.editInvalidDate
    case 'edit_only_open':
      return en.customer.editOnlyOpen
    case 'reopen_only_offered':
      return en.customer.reopenOnlyOffered
    case 'cancel_closed':
      return en.customer.cancelBlocked
    case 'not_found':
      return en.customer.requestMissing
    case 'package_description':
      return en.customer.descriptionRequired
    case 'package_size':
      return en.customer.packageSizeInvalid
    case 'package_weight':
      return en.customer.weightInvalid
    case 'package_quantity':
      return en.customer.quantityInvalid
    case 'packages_required':
      return en.customer.packagesRequired
    case 'create_unconfirmed':
      return en.customer.createUnconfirmed
    default:
      return message
  }
}
