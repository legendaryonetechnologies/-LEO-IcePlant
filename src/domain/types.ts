export type DemoRoleId =
  | 'super_admin'
  | 'business_admin'
  | 'plant_owner'
  | 'shift_supervisor'
  | 'stock_clerk'
  | 'delivery_coordinator'
  | 'accounts'
  | 'employee';

export type ModuleKey =
  | 'dashboard'
  | 'products'
  | 'schedules'
  | 'meters'
  | 'inventory'
  | 'orders'
  | 'billing'
  | 'reports'
  | 'communications'
  | 'settings';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'approve'
  | 'review'
  | 'archive'
  | 'export'
  | 'configure';

export type IceFormatLabel = 'Block Ice' | 'Tube Ice' | 'Cube Ice' | 'Crushed Ice' | 'Flake Ice';
export type UnitType = 'kg' | 'blocks' | 'bags' | 'tons' | 'crates';

export type ShiftCode = 'Morning (06:00–14:00)' | 'Afternoon (14:00–22:00)' | 'Night (22:00–06:00)';

export type ScheduleStatus = 'Planned' | 'In Progress' | 'Completed' | 'Held' | 'Cancelled' | 'Archived';
export type MeterLogStatus = 'Draft' | 'Logged' | 'Verified' | 'Exception' | 'Archived';
export type ReviewResult = 'Pending' | 'Accepted' | 'Held' | 'Rejected' | 'Partial';
export type OrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'Reserved'
  | 'Partially Dispatched'
  | 'Dispatched'
  | 'Cancelled'
  | 'Archived';
export type InvoiceStatus = 'Draft' | 'Posted' | 'Partially Paid' | 'Paid' | 'Voided';

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  managerAlias: string;
  active: boolean;
  createdAt: string;
}

export interface ProductionLine {
  id: string;
  code: string;
  name: string;
  branchId: string;
  ratedUnit: UnitType;
  dailyCapacity: number;
  active: boolean;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  segment: 'Seafood & Cold Chain' | 'Hotel & Catering' | 'Beverage & Events' | 'Medical Transport (Non-clinical)' | 'Retail Distributor';
  contactAlias: string;
  phonePlaceholder: string;
  city: string;
  branchId: string;
  creditLimit: number;
  active: boolean;
}

export interface Vehicle {
  id: string;
  code: string;
  label: string;
  plateDemo: string;
  capacityKg: number;
  driverAlias: string;
  branchId: string;
  active: boolean;
}

export interface StaffMember {
  id: string;
  code: string;
  name: string;
  roleTitle: string;
  demoRole: DemoRoleId;
  branchId: string;
  active: boolean;
}

export interface ProductRecord {
  id: string;
  refCode: string;
  sku: string;
  name: string;
  iceFormat: IceFormatLabel;
  blockWeight: number;
  unit: UnitType;
  statedCapacity: number;
  pricePerUnit: number;
  branchId: string;
  active: boolean;
  archived: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleRecord {
  id: string;
  refCode: string;
  branchId: string;
  shift: ShiftCode;
  planDate: string; // YYYY-MM-DD
  productionLineId: string;
  productId: string;
  operatorId: string;
  targetQty: number;
  unit: UnitType;
  orderId?: string;
  status: ScheduleStatus;
  archived: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BatchMeterLog {
  id: string;
  refCode: string;
  batchCode: string;
  branchId: string;
  scheduleId?: string;
  productId: string;
  date: string; // YYYY-MM-DD
  recordedOutput: number;
  unit: UnitType;
  openingMeterKwh: number;
  closingMeterKwh: number;
  energyDeltaKwh: number;
  energyPerUnitKwh: number | null;
  lossQty: number;
  downtimeNote: string;
  status: MeterLogStatus;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QualityInventoryRecord {
  id: string;
  refCode: string;
  batchLogId: string;
  batchCode: string;
  productId: string;
  branchId: string;
  quantity: number;
  unit: UnitType;
  reviewResult: ReviewResult;
  acceptedQty: number;
  heldQty: number;
  wasteQty: number;
  dispatchedQty: number;
  reservedQty: number;
  location: string;
  date: string; // YYYY-MM-DD
  expiryReviewDate: string; // YYYY-MM-DD
  reviewerId: string;
  notes?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  refCode: string;
  branchId: string;
  productId: string;
  inventoryId?: string;
  batchCode: string;
  orderId?: string;
  type: 'PRODUCTION_ACCEPTED' | 'HOLD' | 'WASTE' | 'RESERVE' | 'RELEASE_RESERVE' | 'DISPATCH' | 'ADJUSTMENT';
  quantityDelta: number; // positive adds available, negative removes
  unit: UnitType;
  date: string;
  actor: string;
  note: string;
  createdAt: string;
}

export interface DispatchEntry {
  id: string;
  dispatchRef: string;
  date: string;
  quantity: number;
  vehicleId: string;
  inventoryId: string;
  batchCode: string;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  refCode: string;
  branchId: string;
  customerId: string;
  productId: string;
  requestedQty: number;
  unit: UnitType;
  unitRateSnapshot: number;
  reservedQty: number;
  actualDispatchQty: number;
  reservedInventoryId?: string;
  deliveryDate: string; // YYYY-MM-DD
  deliveryTime: string; // e.g. "09:00 AM"
  assignedVehicleId?: string;
  status: OrderStatus;
  cancellationReason?: string;
  dispatches: DispatchEntry[];
  archived: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEntry {
  id: string;
  receiptRef: string;
  date: string;
  amount: number;
  mode: 'Cash' | 'UPI (Demo)' | 'Bank Transfer (Demo)' | 'Cheque (Demo)';
  referenceNote: string;
}

export interface BillingRecord {
  id: string;
  refCode: string;
  branchId: string;
  orderId: string;
  customerId: string;
  productId: string;
  issueDate: string;
  dueDate: string;
  qty: number;
  unit: UnitType;
  rate: number;
  discountAmount: number;
  taxRatePercent: number;
  taxLabel: string;
  taxAmount: number;
  deliveryFee: number;
  depositAmount: number;
  enteredUtilityCost: number;
  subtotal: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  receiptRef: string;
  payments: PaymentEntry[];
  status: InvoiceStatus;
  voidReason?: string;
  notes?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunicationDraft {
  id: string;
  refCode: string;
  branchId: string;
  eventType: 'Order Reserved' | 'Dispatch Ready' | 'Payment Reminder' | 'Stock Hold Alert' | 'Shift Notice';
  recipientAlias: string;
  channel: 'WhatsApp Demo' | 'Local Notice';
  linkedRef?: string;
  message: string;
  status: 'Draft' | 'Simulated Sent';
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: DemoRoleId;
  branchId: string;
  module: ModuleKey;
  action: string;
  entityRef: string;
  summary: string;
}

export interface AppSettings {
  companyName: string;
  productName: string;
  tagline: string;
  gstinDemo: string;
  registeredAddress: string;
  supportPhoneDemo: string;
  supportEmailDemo: string;
  currencySymbol: string;
  currencyCode: string;
  defaultTaxLabel: string;
  defaultTaxRatePercent: number;
  dateFormat: 'dd MMM yyyy' | 'yyyy-MM-dd' | 'dd/MM/yyyy';
  theme: 'light' | 'dark';
  numberPrefixes: {
    product: string;
    schedule: string;
    batch: string;
    inventory: string;
    order: string;
    invoice: string;
  };
  workingHours: {
    morning: string;
    afternoon: string;
    night: string;
  };
  defaultElectricityRatePerKwh: number;
  whatsappTemplateOrder: string;
  whatsappTemplateDispatch: string;
  whatsappTemplatePayment: string;
  invoiceFooterNote: string;
}

export interface IcePlantDatabase {
  schemaVersion: number;
  lastSavedAt: string;
  activeBranchId: string; // 'ALL' for combined admin view or branch id
  activeRole: DemoRoleId;
  branches: Branch[];
  productionLines: ProductionLine[];
  customers: Customer[];
  vehicles: Vehicle[];
  staff: StaffMember[];
  products: ProductRecord[];
  schedules: ScheduleRecord[];
  meterLogs: BatchMeterLog[];
  inventory: QualityInventoryRecord[];
  stockMovements: StockMovement[];
  orders: OrderRecord[];
  billings: BillingRecord[];
  communications: CommunicationDraft[];
  auditLog: AuditEntry[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}
