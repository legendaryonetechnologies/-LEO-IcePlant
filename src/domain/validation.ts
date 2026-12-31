import { z } from 'zod';

export const productSchema = z.object({
  sku: z.string().trim().min(2, 'SKU is required').max(30),
  name: z.string().trim().min(2, 'Product name is required').max(80),
  iceFormat: z.enum(['Block Ice', 'Tube Ice', 'Cube Ice', 'Crushed Ice', 'Flake Ice']),
  blockWeight: z.coerce.number().positive('Weight must be greater than 0').max(5000),
  unit: z.enum(['kg', 'blocks', 'bags', 'tons', 'crates']),
  statedCapacity: z.coerce.number().positive('Stated capacity must be positive').max(1000000),
  pricePerUnit: z.coerce.number().nonnegative('Price cannot be negative').max(1000000),
  branchId: z.string().min(1, 'Branch is required'),
  active: z.boolean(),
  notes: z.string().max(400).optional(),
});

export const scheduleSchema = z.object({
  branchId: z.string().min(1, 'Branch is required'),
  shift: z.enum([
    'Morning (06:00–14:00)',
    'Afternoon (14:00–22:00)',
    'Night (22:00–06:00)',
  ]),
  planDate: z.string().min(8, 'Plan date is required'),
  productionLineId: z.string().min(1, 'Production line is required'),
  productId: z.string().min(1, 'Product is required'),
  operatorId: z.string().min(1, 'Operator is required'),
  targetQty: z.coerce.number().positive('Target quantity must be positive').max(100000),
  unit: z.enum(['kg', 'blocks', 'bags', 'tons', 'crates']),
  orderId: z.string().optional(),
  status: z.enum(['Planned', 'In Progress', 'Completed', 'Held', 'Cancelled', 'Archived']),
  notes: z.string().max(400).optional(),
});

export const meterLogSchema = z
  .object({
    branchId: z.string().min(1, 'Branch is required'),
    batchCode: z.string().trim().min(2, 'Batch reference is required').max(40),
    scheduleId: z.string().optional(),
    productId: z.string().min(1, 'Product is required'),
    date: z.string().min(8, 'Date is required'),
    recordedOutput: z.coerce.number().nonnegative('Output cannot be negative').max(1000000),
    unit: z.enum(['kg', 'blocks', 'bags', 'tons', 'crates']),
    openingMeterKwh: z.coerce.number().nonnegative('Opening meter cannot be negative'),
    closingMeterKwh: z.coerce.number().nonnegative('Closing meter cannot be negative'),
    lossQty: z.coerce.number().nonnegative('Loss cannot be negative').max(100000),
    downtimeNote: z.string().max(500),
    status: z.enum(['Draft', 'Logged', 'Verified', 'Exception', 'Archived']),
  })
  .refine((d) => d.closingMeterKwh >= d.openingMeterKwh, {
    message: 'Closing meter reading must be greater than or equal to opening reading',
    path: ['closingMeterKwh'],
  });

export const inventorySchema = z
  .object({
    branchId: z.string().min(1, 'Branch is required'),
    batchLogId: z.string().min(1, 'Linked batch log is required'),
    quantity: z.coerce.number().positive('Quantity must be positive'),
    reviewResult: z.enum(['Pending', 'Accepted', 'Held', 'Rejected', 'Partial']),
    acceptedQty: z.coerce.number().nonnegative(),
    heldQty: z.coerce.number().nonnegative(),
    wasteQty: z.coerce.number().nonnegative(),
    location: z.string().trim().min(2, 'Cold room / location is required').max(80),
    date: z.string().min(8, 'Review date is required'),
    expiryReviewDate: z.string().min(8, 'Expiry review date is required'),
    reviewerId: z.string().min(1, 'Reviewer is required'),
    notes: z.string().max(400).optional(),
  })
  .refine(
    (d) => {
      if (d.reviewResult === 'Pending') return true;
      return Math.abs(d.acceptedQty + d.heldQty + d.wasteQty - d.quantity) < 0.01;
    },
    {
      message: 'Accepted + Held + Waste must equal the reviewed batch quantity',
      path: ['acceptedQty'],
    }
  )
  .refine((d) => d.expiryReviewDate >= d.date, {
    message: 'Expiry review date cannot be before review date',
    path: ['expiryReviewDate'],
  });

export const orderSchema = z.object({
  branchId: z.string().min(1, 'Branch is required'),
  customerId: z.string().min(1, 'Customer is required'),
  productId: z.string().min(1, 'Product is required'),
  requestedQty: z.coerce.number().positive('Requested quantity must be positive'),
  unit: z.enum(['kg', 'blocks', 'bags', 'tons', 'crates']),
  unitRateSnapshot: z.coerce.number().nonnegative(),
  deliveryDate: z.string().min(8, 'Delivery date is required'),
  deliveryTime: z.string().trim().min(2, 'Delivery time slot is required'),
  assignedVehicleId: z.string().optional(),
  notes: z.string().max(400).optional(),
});

export const billingSchema = z.object({
  branchId: z.string().min(1, 'Branch is required'),
  orderId: z.string().min(1, 'Linked order is required'),
  issueDate: z.string().min(8, 'Issue date is required'),
  dueDate: z.string().min(8, 'Due date is required'),
  qty: z.coerce.number().positive('Quantity must be positive'),
  rate: z.coerce.number().nonnegative('Rate cannot be negative'),
  discountAmount: z.coerce.number().nonnegative(),
  taxRatePercent: z.coerce.number().min(0).max(50),
  taxLabel: z.string().trim().min(1).max(30),
  deliveryFee: z.coerce.number().nonnegative(),
  depositAmount: z.coerce.number().nonnegative(),
  enteredUtilityCost: z.coerce.number().nonnegative(),
  notes: z.string().max(400).optional(),
}).refine((d) => d.dueDate >= d.issueDate, {
  message: 'Due date cannot be earlier than issue date',
  path: ['dueDate'],
});

export const backupEnvelopeSchema = z.object({
  schemaVersion: z.number().int().positive(),
  branches: z.array(z.object({ id: z.string() })).min(1, 'At least one branch is required'),
  products: z.array(z.object({ id: z.string(), branchId: z.string(), sku: z.string() })),
  schedules: z.array(z.object({ id: z.string(), branchId: z.string(), productId: z.string() })),
  meterLogs: z.array(z.object({ id: z.string(), branchId: z.string(), productId: z.string() })),
  inventory: z.array(z.object({ id: z.string(), branchId: z.string(), productId: z.string(), batchLogId: z.string() })),
  stockMovements: z.array(z.object({ id: z.string(), branchId: z.string(), productId: z.string() })),
  orders: z.array(z.object({ id: z.string(), branchId: z.string(), customerId: z.string(), productId: z.string() })),
  billings: z.array(z.object({ id: z.string(), branchId: z.string(), orderId: z.string() })),
  settings: z.object({ companyName: z.string(), productName: z.string() }),
});
