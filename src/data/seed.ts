import type { IcePlantDatabase } from '../domain/types';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysAheadIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createSeedDatabase(): IcePlantDatabase {
  const now = new Date().toISOString();

  return {
    schemaVersion: 1,
    lastSavedAt: now,
    activeBranchId: 'ALL',
    activeRole: 'super_admin',
    settings: {
      companyName: 'LEO IcePlant (Demo Operations)',
      productName: 'LEO IcePlant',
      tagline: 'Where Innovation Meets Excellence',
      gstinDemo: '33AAACL0123F1Z9 (DEMO)',
      registeredAddress: 'Plot 14, Ambattur Industrial Estate, Chennai, Tamil Nadu 600058 (Fictional Demo Address)',
      supportPhoneDemo: '+91 90000 00166 (Demo Alias)',
      supportEmailDemo: 'demo-ops@iceplant.example',
      currencySymbol: '₹',
      currencyCode: 'INR',
      defaultTaxLabel: 'GST (Demo)',
      defaultTaxRatePercent: 5,
      dateFormat: 'dd MMM yyyy',
      theme: 'light',
      numberPrefixes: {
        product: 'PRD',
        schedule: 'SCH',
        batch: 'BCH',
        inventory: 'INV',
        order: 'ORD',
        invoice: 'BIL',
      },
      workingHours: {
        morning: '06:00 – 14:00',
        afternoon: '14:00 – 22:00',
        night: '22:00 – 06:00',
      },
      defaultElectricityRatePerKwh: 8.5,
      whatsappTemplateOrder:
        'Demo Notice: Order {ref} for {customer} ({qty} {unit} {product}) has been reserved. Scheduled slot: {date} {time}. — LEO IcePlant',
      whatsappTemplateDispatch:
        'Demo Notice: Order {ref} dispatched via {vehicle}. Qty dispatched: {qty} {unit}. Local manifest recorded. — LEO IcePlant',
      whatsappTemplatePayment:
        'Demo Notice: Payment reminder for Invoice {ref} ({customer}). Outstanding balance: {balance}. Please verify locally. — LEO IcePlant',
      invoiceFooterNote:
        'DEMO DOCUMENT — Generated from synthetic local data in LEO IcePlant. Not a legally valid tax invoice.',
    },
    branches: [
      {
        id: 'br-che',
        code: 'CHE-01',
        name: 'Chennai Ambattur Plant',
        city: 'Chennai',
        address: 'Plot 14, Ambattur Industrial Estate, Chennai 600058',
        phone: '+91 90000 11001',
        managerAlias: 'Aravind Natarajan',
        active: true,
        createdAt: '2026-01-05T08:00:00Z',
      },
      {
        id: 'br-tut',
        code: 'TUT-02',
        name: 'Thoothukudi Harbour Plant',
        city: 'Thoothukudi',
        address: '12 Harbour Link Road, Thoothukudi 628004',
        phone: '+91 90000 11002',
        managerAlias: 'Meenakshi Sundaram',
        active: true,
        createdAt: '2026-01-08T08:00:00Z',
      },
      {
        id: 'br-cbe',
        code: 'CBE-03',
        name: 'Coimbatore Peelamedu Depot',
        city: 'Coimbatore',
        address: '88 Avinashi Service Lane, Coimbatore 641004',
        phone: '+91 90000 11003',
        managerAlias: 'Karthikeyan Pillai',
        active: true,
        createdAt: '2026-01-12T08:00:00Z',
      },
    ],
    productionLines: [
      { id: 'ln-che-a', code: 'CHE-LN-A', name: 'Block Line A (North Bay)', branchId: 'br-che', ratedUnit: 'blocks', dailyCapacity: 400, active: true },
      { id: 'ln-che-b', code: 'CHE-LN-B', name: 'Tube & Cube Line B', branchId: 'br-che', ratedUnit: 'bags', dailyCapacity: 600, active: true },
      { id: 'ln-tut-a', code: 'TUT-LN-A', name: 'Marine Block Line A', branchId: 'br-tut', ratedUnit: 'blocks', dailyCapacity: 500, active: true },
      { id: 'ln-tut-b', code: 'TUT-LN-B', name: 'Flake Line B (Pier)', branchId: 'br-tut', ratedUnit: 'kg', dailyCapacity: 8000, active: true },
      { id: 'ln-cbe-a', code: 'CBE-LN-A', name: 'Packaged Cube Line A', branchId: 'br-cbe', ratedUnit: 'bags', dailyCapacity: 450, active: true },
    ],
    customers: [
      { id: 'cu-01', code: 'CUS-001', name: 'Coromandel Seafood Exports', segment: 'Seafood & Cold Chain', contactAlias: 'Senthil K.', phonePlaceholder: '+91 90001 00001', city: 'Chennai', branchId: 'br-che', creditLimit: 150000, active: true },
      { id: 'cu-02', code: 'CUS-002', name: 'Marina Grand Catering', segment: 'Hotel & Catering', contactAlias: 'Priya R.', phonePlaceholder: '+91 90001 00002', city: 'Chennai', branchId: 'br-che', creditLimit: 80000, active: true },
      { id: 'cu-03', code: 'CUS-003', name: 'Kovai Beverage Events', segment: 'Beverage & Events', contactAlias: 'Dinesh M.', phonePlaceholder: '+91 90001 00003', city: 'Coimbatore', branchId: 'br-cbe', creditLimit: 60000, active: true },
      { id: 'cu-04', code: 'CUS-004', name: 'Pearl City Fisheries Co.', segment: 'Seafood & Cold Chain', contactAlias: 'Selvam V.', phonePlaceholder: '+91 90001 00004', city: 'Thoothukudi', branchId: 'br-tut', creditLimit: 200000, active: true },
      { id: 'cu-05', code: 'CUS-005', name: 'Bayview Harbour Traders', segment: 'Seafood & Cold Chain', contactAlias: 'Anthony J.', phonePlaceholder: '+91 90001 00005', city: 'Thoothukudi', branchId: 'br-tut', creditLimit: 120000, active: true },
      { id: 'cu-06', code: 'CUS-006', name: 'Adyar Cool Mart', segment: 'Retail Distributor', contactAlias: 'Lakshmi N.', phonePlaceholder: '+91 90001 00006', city: 'Chennai', branchId: 'br-che', creditLimit: 50000, active: true },
      { id: 'cu-07', code: 'CUS-007', name: 'Nilgiri Fresh Logistics', segment: 'Medical Transport (Non-clinical)', contactAlias: 'Raghav S.', phonePlaceholder: '+91 90001 00007', city: 'Coimbatore', branchId: 'br-cbe', creditLimit: 90000, active: true },
      { id: 'cu-08', code: 'CUS-008', name: 'ECR Banquet House', segment: 'Hotel & Catering', contactAlias: 'Divya P.', phonePlaceholder: '+91 90001 00008', city: 'Chennai', branchId: 'br-che', creditLimit: 75000, active: true },
      { id: 'cu-09', code: 'CUS-009', name: 'Gulf Coast Chilling Depot', segment: 'Seafood & Cold Chain', contactAlias: 'Murugan T.', phonePlaceholder: '+91 90001 00009', city: 'Thoothukudi', branchId: 'br-tut', creditLimit: 180000, active: true },
      { id: 'cu-10', code: 'CUS-010', name: 'Singai Party Supplies', segment: 'Beverage & Events', contactAlias: 'Nandhini B.', phonePlaceholder: '+91 90001 00010', city: 'Coimbatore', branchId: 'br-cbe', creditLimit: 45000, active: true },
    ],
    vehicles: [
      { id: 'vh-01', code: 'VEH-01', label: 'Insulated Van 01', plateDemo: 'TN-01-DEMO-101', capacityKg: 2500, driverAlias: 'Bala Krishnan', branchId: 'br-che', active: true },
      { id: 'vh-02', code: 'VEH-02', label: 'Mini Truck 02', plateDemo: 'TN-01-DEMO-204', capacityKg: 4000, driverAlias: 'Surya Prakash', branchId: 'br-che', active: true },
      { id: 'vh-03', code: 'VEH-03', label: 'Harbour Carrier 03', plateDemo: 'TN-69-DEMO-308', capacityKg: 6000, driverAlias: 'Velmurugan P.', branchId: 'br-tut', active: true },
      { id: 'vh-04', code: 'VEH-04', label: 'Pier Reefer 04', plateDemo: 'TN-69-DEMO-412', capacityKg: 5000, driverAlias: 'Jeganathan M.', branchId: 'br-tut', active: true },
      { id: 'vh-05', code: 'VEH-05', label: 'Depot Van 05', plateDemo: 'TN-37-DEMO-505', capacityKg: 2000, driverAlias: 'Praveen Kumar', branchId: 'br-cbe', active: true },
      { id: 'vh-06', code: 'VEH-06', label: 'Express Carrier 06', plateDemo: 'TN-37-DEMO-619', capacityKg: 3000, driverAlias: 'Manikandan R.', branchId: 'br-cbe', active: true },
    ],
    staff: [
      { id: 'st-01', code: 'EMP-01', name: 'Aravind Natarajan', roleTitle: 'Plant Owner', demoRole: 'plant_owner', branchId: 'br-che', active: true },
      { id: 'st-02', code: 'EMP-02', name: 'Vigneshwaran S.', roleTitle: 'Shift Supervisor', demoRole: 'shift_supervisor', branchId: 'br-che', active: true },
      { id: 'st-03', code: 'EMP-03', name: 'Kavitha Devi', roleTitle: 'Stock Clerk', demoRole: 'stock_clerk', branchId: 'br-che', active: true },
      { id: 'st-04', code: 'EMP-04', name: 'Suresh Babu', roleTitle: 'Delivery Coordinator', demoRole: 'delivery_coordinator', branchId: 'br-che', active: true },
      { id: 'st-05', code: 'EMP-05', name: 'Anitha Rajendran', roleTitle: 'Accounts Lead', demoRole: 'accounts', branchId: 'br-che', active: true },
      { id: 'st-06', code: 'EMP-06', name: 'Meenakshi Sundaram', roleTitle: 'Shift Supervisor', demoRole: 'shift_supervisor', branchId: 'br-tut', active: true },
      { id: 'st-07', code: 'EMP-07', name: 'Saravanan K.', roleTitle: 'Stock Clerk', demoRole: 'stock_clerk', branchId: 'br-tut', active: true },
      { id: 'st-08', code: 'EMP-08', name: 'Karthikeyan Pillai', roleTitle: 'Depot Supervisor', demoRole: 'business_admin', branchId: 'br-cbe', active: true },
    ],
    products: [
      { id: 'pr-01', refCode: 'PRD-2026-001', sku: 'ICE-BLK-50', name: 'Standard Block Ice 50kg', iceFormat: 'Block Ice', blockWeight: 50, unit: 'blocks', statedCapacity: 400, pricePerUnit: 140, branchId: 'br-che', active: true, archived: false, notes: 'Commercial wholesale block record.', createdAt: '2026-01-15T09:00:00Z', updatedAt: now },
      { id: 'pr-02', refCode: 'PRD-2026-002', sku: 'ICE-TUB-20', name: 'Tube Ice Pack 20kg', iceFormat: 'Tube Ice', blockWeight: 20, unit: 'bags', statedCapacity: 500, pricePerUnit: 95, branchId: 'br-che', active: true, archived: false, notes: 'Bagged commercial tube format.', createdAt: '2026-01-16T09:00:00Z', updatedAt: now },
      { id: 'pr-03', refCode: 'PRD-2026-003', sku: 'ICE-CUB-10', name: 'Cube Ice Bag 10kg', iceFormat: 'Cube Ice', blockWeight: 10, unit: 'bags', statedCapacity: 600, pricePerUnit: 65, branchId: 'br-che', active: true, archived: false, notes: 'Hospitality & beverage pack.', createdAt: '2026-01-18T09:00:00Z', updatedAt: now },
      { id: 'pr-04', refCode: 'PRD-2026-004', sku: 'ICE-CRU-25', name: 'Crushed Ice Sack 25kg', iceFormat: 'Crushed Ice', blockWeight: 25, unit: 'bags', statedCapacity: 350, pricePerUnit: 80, branchId: 'br-che', active: true, archived: false, notes: 'Catering & display pack.', createdAt: '2026-01-20T09:00:00Z', updatedAt: now },
      { id: 'pr-05', refCode: 'PRD-2026-005', sku: 'ICE-MBL-50', name: 'Marine Block Ice 50kg', iceFormat: 'Block Ice', blockWeight: 50, unit: 'blocks', statedCapacity: 550, pricePerUnit: 130, branchId: 'br-tut', active: true, archived: false, notes: 'Harbour vessel commercial block.', createdAt: '2026-01-22T09:00:00Z', updatedAt: now },
      { id: 'pr-06', refCode: 'PRD-2026-006', sku: 'ICE-FLK-KG', name: 'Bulk Flake Ice (kg)', iceFormat: 'Flake Ice', blockWeight: 1, unit: 'kg', statedCapacity: 8000, pricePerUnit: 4.5, branchId: 'br-tut', active: true, archived: false, notes: 'Measured bulk flake dispatch.', createdAt: '2026-01-24T09:00:00Z', updatedAt: now },
      { id: 'pr-07', refCode: 'PRD-2026-007', sku: 'ICE-CRU-50', name: 'Harbour Crushed Crate 50kg', iceFormat: 'Crushed Ice', blockWeight: 50, unit: 'crates', statedCapacity: 300, pricePerUnit: 155, branchId: 'br-tut', active: true, archived: false, notes: 'Reusable crate record.', createdAt: '2026-01-26T09:00:00Z', updatedAt: now },
      { id: 'pr-08', refCode: 'PRD-2026-008', sku: 'ICE-CUB-05', name: 'Event Cube Bag 5kg', iceFormat: 'Cube Ice', blockWeight: 5, unit: 'bags', statedCapacity: 450, pricePerUnit: 40, branchId: 'br-cbe', active: true, archived: false, notes: 'Retail & event pack.', createdAt: '2026-01-28T09:00:00Z', updatedAt: now },
      { id: 'pr-09', refCode: 'PRD-2026-009', sku: 'ICE-TUB-15', name: 'Depot Tube Bag 15kg', iceFormat: 'Tube Ice', blockWeight: 15, unit: 'bags', statedCapacity: 350, pricePerUnit: 78, branchId: 'br-cbe', active: true, archived: false, notes: 'Standard depot pack.', createdAt: '2026-02-01T09:00:00Z', updatedAt: now },
      { id: 'pr-10', refCode: 'PRD-2026-010', sku: 'ICE-BLK-25', name: 'Compact Block Ice 25kg', iceFormat: 'Block Ice', blockWeight: 25, unit: 'blocks', statedCapacity: 250, pricePerUnit: 82, branchId: 'br-cbe', active: false, archived: false, notes: 'Seasonal inactive SKU.', createdAt: '2026-02-03T09:00:00Z', updatedAt: now },
    ],
    schedules: [
      { id: 'sc-01', refCode: 'SCH-2026-001', branchId: 'br-che', shift: 'Morning (06:00–14:00)', planDate: daysAgoIso(5), productionLineId: 'ln-che-a', productId: 'pr-01', operatorId: 'st-02', targetQty: 180, unit: 'blocks', orderId: 'or-01', status: 'Completed', archived: false, notes: 'Completed on schedule.', createdAt: now, updatedAt: now },
      { id: 'sc-02', refCode: 'SCH-2026-002', branchId: 'br-che', shift: 'Afternoon (14:00–22:00)', planDate: daysAgoIso(4), productionLineId: 'ln-che-b', productId: 'pr-02', operatorId: 'st-02', targetQty: 260, unit: 'bags', orderId: 'or-02', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-03', refCode: 'SCH-2026-003', branchId: 'br-che', shift: 'Morning (06:00–14:00)', planDate: daysAgoIso(3), productionLineId: 'ln-che-b', productId: 'pr-03', operatorId: 'st-03', targetQty: 300, unit: 'bags', orderId: 'or-03', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-04', refCode: 'SCH-2026-004', branchId: 'br-tut', shift: 'Morning (06:00–14:00)', planDate: daysAgoIso(3), productionLineId: 'ln-tut-a', productId: 'pr-05', operatorId: 'st-06', targetQty: 240, unit: 'blocks', orderId: 'or-04', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-05', refCode: 'SCH-2026-005', branchId: 'br-tut', shift: 'Night (22:00–06:00)', planDate: daysAgoIso(2), productionLineId: 'ln-tut-b', productId: 'pr-06', operatorId: 'st-06', targetQty: 2000, unit: 'kg', orderId: 'or-05', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-06', refCode: 'SCH-2026-006', branchId: 'br-cbe', shift: 'Morning (06:00–14:00)', planDate: daysAgoIso(2), productionLineId: 'ln-cbe-a', productId: 'pr-08', operatorId: 'st-08', targetQty: 220, unit: 'bags', orderId: 'or-06', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-07', refCode: 'SCH-2026-007', branchId: 'br-che', shift: 'Morning (06:00–14:00)', planDate: daysAgoIso(1), productionLineId: 'ln-che-a', productId: 'pr-01', operatorId: 'st-02', targetQty: 200, unit: 'blocks', status: 'Completed', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-08', refCode: 'SCH-2026-008', branchId: 'br-che', shift: 'Afternoon (14:00–22:00)', planDate: daysAgoIso(0), productionLineId: 'ln-che-b', productId: 'pr-04', operatorId: 'st-02', targetQty: 180, unit: 'bags', status: 'In Progress', archived: false, notes: 'Active shift record.', createdAt: now, updatedAt: now },
      { id: 'sc-09', refCode: 'SCH-2026-009', branchId: 'br-tut', shift: 'Afternoon (14:00–22:00)', planDate: daysAheadIso(1), productionLineId: 'ln-tut-a', productId: 'pr-05', operatorId: 'st-06', targetQty: 250, unit: 'blocks', status: 'Planned', archived: false, createdAt: now, updatedAt: now },
      { id: 'sc-10', refCode: 'SCH-2026-010', branchId: 'br-cbe', shift: 'Afternoon (14:00–22:00)', planDate: daysAheadIso(2), productionLineId: 'ln-cbe-a', productId: 'pr-09', operatorId: 'st-08', targetQty: 160, unit: 'bags', status: 'Held', archived: false, notes: 'Awaiting operator confirmation.', createdAt: now, updatedAt: now },
    ],
    meterLogs: [
      { id: 'ml-01', refCode: 'BCH-2026-001', batchCode: 'LOT-CHE-0101', branchId: 'br-che', scheduleId: 'sc-01', productId: 'pr-01', date: daysAgoIso(5), recordedOutput: 180, unit: 'blocks', openingMeterKwh: 42100, closingMeterKwh: 42640, energyDeltaKwh: 540, energyPerUnitKwh: 3, lossQty: 4, downtimeNote: 'None recorded.', status: 'Verified', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-02', refCode: 'BCH-2026-002', batchCode: 'LOT-CHE-0102', branchId: 'br-che', scheduleId: 'sc-02', productId: 'pr-02', date: daysAgoIso(4), recordedOutput: 255, unit: 'bags', openingMeterKwh: 42640, closingMeterKwh: 43022, energyDeltaKwh: 382, energyPerUnitKwh: 1.5, lossQty: 5, downtimeNote: '15 min conveyor pause logged.', status: 'Verified', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-03', refCode: 'BCH-2026-003', batchCode: 'LOT-CHE-0103', branchId: 'br-che', scheduleId: 'sc-03', productId: 'pr-03', date: daysAgoIso(3), recordedOutput: 295, unit: 'bags', openingMeterKwh: 43022, closingMeterKwh: 43376, energyDeltaKwh: 354, energyPerUnitKwh: 1.2, lossQty: 3, downtimeNote: 'Routine packaging change.', status: 'Verified', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-04', refCode: 'BCH-2026-004', batchCode: 'LOT-TUT-0201', branchId: 'br-tut', scheduleId: 'sc-04', productId: 'pr-05', date: daysAgoIso(3), recordedOutput: 238, unit: 'blocks', openingMeterKwh: 68100, closingMeterKwh: 68814, energyDeltaKwh: 714, energyPerUnitKwh: 3, lossQty: 2, downtimeNote: 'Normal run.', status: 'Verified', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-05', refCode: 'BCH-2026-005', batchCode: 'LOT-TUT-0202', branchId: 'br-tut', scheduleId: 'sc-05', productId: 'pr-06', date: daysAgoIso(2), recordedOutput: 1960, unit: 'kg', openingMeterKwh: 68814, closingMeterKwh: 69108, energyDeltaKwh: 294, energyPerUnitKwh: 0.15, lossQty: 40, downtimeNote: 'Meltage variance recorded during transfer.', status: 'Logged', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-06', refCode: 'BCH-2026-006', batchCode: 'LOT-CBE-0301', branchId: 'br-cbe', scheduleId: 'sc-06', productId: 'pr-08', date: daysAgoIso(2), recordedOutput: 218, unit: 'bags', openingMeterKwh: 19450, closingMeterKwh: 19668, energyDeltaKwh: 218, energyPerUnitKwh: 1, lossQty: 2, downtimeNote: 'None recorded.', status: 'Verified', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-07', refCode: 'BCH-2026-007', batchCode: 'LOT-CHE-0104', branchId: 'br-che', scheduleId: 'sc-07', productId: 'pr-01', date: daysAgoIso(1), recordedOutput: 190, unit: 'blocks', openingMeterKwh: 43376, closingMeterKwh: 44136, energyDeltaKwh: 760, energyPerUnitKwh: 4, lossQty: 10, downtimeNote: 'EXCEPTION: Unusually high meter delta noted vs prior batch. Manual supervisor review requested.', status: 'Exception', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-08', refCode: 'BCH-2026-008', batchCode: 'LOT-TUT-0203', branchId: 'br-tut', productId: 'pr-07', date: daysAgoIso(1), recordedOutput: 120, unit: 'crates', openingMeterKwh: 69108, closingMeterKwh: 69384, energyDeltaKwh: 276, energyPerUnitKwh: 2.3, lossQty: 2, downtimeNote: 'Crate tally verified.', status: 'Logged', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-09', refCode: 'BCH-2026-009', batchCode: 'LOT-CBE-0302', branchId: 'br-cbe', productId: 'pr-09', date: daysAgoIso(0), recordedOutput: 140, unit: 'bags', openingMeterKwh: 19668, closingMeterKwh: 19850, energyDeltaKwh: 182, energyPerUnitKwh: 1.3, lossQty: 1, downtimeNote: 'Ongoing morning tally.', status: 'Draft', archived: false, createdAt: now, updatedAt: now },
      { id: 'ml-10', refCode: 'BCH-2026-010', batchCode: 'LOT-CHE-0105', branchId: 'br-che', productId: 'pr-04', date: daysAgoIso(0), recordedOutput: 165, unit: 'bags', openingMeterKwh: 44136, closingMeterKwh: 44416, energyDeltaKwh: 280, energyPerUnitKwh: 1.7, lossQty: 4, downtimeNote: 'Shift in progress.', status: 'Logged', archived: false, createdAt: now, updatedAt: now },
    ],
    inventory: [
      { id: 'iv-01', refCode: 'INV-2026-001', batchLogId: 'ml-01', batchCode: 'LOT-CHE-0101', productId: 'pr-01', branchId: 'br-che', quantity: 180, unit: 'blocks', reviewResult: 'Accepted', acceptedQty: 174, heldQty: 2, wasteQty: 4, dispatchedQty: 80, reservedQty: 40, location: 'Cold Room A-1', date: daysAgoIso(5), expiryReviewDate: daysAheadIso(2), reviewerId: 'st-03', notes: 'Manual count verified.', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-02', refCode: 'INV-2026-002', batchLogId: 'ml-02', batchCode: 'LOT-CHE-0102', productId: 'pr-02', branchId: 'br-che', quantity: 255, unit: 'bags', reviewResult: 'Accepted', acceptedQty: 245, heldQty: 5, wasteQty: 5, dispatchedQty: 120, reservedQty: 50, location: 'Cold Room B-2', date: daysAgoIso(4), expiryReviewDate: daysAheadIso(3), reviewerId: 'st-03', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-03', refCode: 'INV-2026-003', batchLogId: 'ml-03', batchCode: 'LOT-CHE-0103', productId: 'pr-03', branchId: 'br-che', quantity: 295, unit: 'bags', reviewResult: 'Accepted', acceptedQty: 290, heldQty: 2, wasteQty: 3, dispatchedQty: 150, reservedQty: 60, location: 'Cold Room B-1', date: daysAgoIso(3), expiryReviewDate: daysAheadIso(4), reviewerId: 'st-03', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-04', refCode: 'INV-2026-004', batchLogId: 'ml-04', batchCode: 'LOT-TUT-0201', productId: 'pr-05', branchId: 'br-tut', quantity: 238, unit: 'blocks', reviewResult: 'Accepted', acceptedQty: 232, heldQty: 4, wasteQty: 2, dispatchedQty: 100, reservedQty: 80, location: 'Harbour Vault 1', date: daysAgoIso(3), expiryReviewDate: daysAheadIso(2), reviewerId: 'st-07', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-05', refCode: 'INV-2026-005', batchLogId: 'ml-05', batchCode: 'LOT-TUT-0202', productId: 'pr-06', branchId: 'br-tut', quantity: 1960, unit: 'kg', reviewResult: 'Partial', acceptedQty: 1850, heldQty: 70, wasteQty: 40, dispatchedQty: 900, reservedQty: 400, location: 'Pier Silo 2', date: daysAgoIso(2), expiryReviewDate: daysAheadIso(1), reviewerId: 'st-07', notes: '70 kg set aside for manual re-weigh.', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-06', refCode: 'INV-2026-006', batchLogId: 'ml-06', batchCode: 'LOT-CBE-0301', productId: 'pr-08', branchId: 'br-cbe', quantity: 218, unit: 'bags', reviewResult: 'Accepted', acceptedQty: 214, heldQty: 2, wasteQty: 2, dispatchedQty: 90, reservedQty: 40, location: 'Depot Freezer 1', date: daysAgoIso(2), expiryReviewDate: daysAheadIso(5), reviewerId: 'st-08', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-07', refCode: 'INV-2026-007', batchLogId: 'ml-07', batchCode: 'LOT-CHE-0104', productId: 'pr-01', branchId: 'br-che', quantity: 190, unit: 'blocks', reviewResult: 'Held', acceptedQty: 0, heldQty: 180, wasteQty: 10, dispatchedQty: 0, reservedQty: 0, location: 'Hold Bay A-H', date: daysAgoIso(1), expiryReviewDate: daysAgoIso(0), reviewerId: 'st-03', notes: 'Held pending meter exception note review.', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-08', refCode: 'INV-2026-008', batchLogId: 'ml-08', batchCode: 'LOT-TUT-0203', productId: 'pr-07', branchId: 'br-tut', quantity: 120, unit: 'crates', reviewResult: 'Pending', acceptedQty: 0, heldQty: 0, wasteQty: 0, dispatchedQty: 0, reservedQty: 0, location: 'Staging Dock 2', date: daysAgoIso(1), expiryReviewDate: daysAheadIso(3), reviewerId: 'st-07', notes: 'Awaiting manual stock count.', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-09', refCode: 'INV-2026-009', batchLogId: 'ml-09', batchCode: 'LOT-CBE-0302', productId: 'pr-09', branchId: 'br-cbe', quantity: 140, unit: 'bags', reviewResult: 'Pending', acceptedQty: 0, heldQty: 0, wasteQty: 0, dispatchedQty: 0, reservedQty: 0, location: 'Depot Staging', date: daysAgoIso(0), expiryReviewDate: daysAheadIso(4), reviewerId: 'st-08', archived: false, createdAt: now, updatedAt: now },
      { id: 'iv-10', refCode: 'INV-2026-010', batchLogId: 'ml-10', batchCode: 'LOT-CHE-0105', productId: 'pr-04', branchId: 'br-che', quantity: 165, unit: 'bags', reviewResult: 'Accepted', acceptedQty: 161, heldQty: 0, wasteQty: 4, dispatchedQty: 0, reservedQty: 0, location: 'Cold Room C-1', date: daysAgoIso(0), expiryReviewDate: daysAheadIso(5), reviewerId: 'st-03', archived: false, createdAt: now, updatedAt: now },
    ],
    stockMovements: [
      { id: 'sm-01', refCode: 'MOV-001', branchId: 'br-che', productId: 'pr-01', inventoryId: 'iv-01', batchCode: 'LOT-CHE-0101', type: 'PRODUCTION_ACCEPTED', quantityDelta: 174, unit: 'blocks', date: daysAgoIso(5), actor: 'Kavitha Devi', note: 'Accepted into Cold Room A-1', createdAt: now },
      { id: 'sm-02', refCode: 'MOV-002', branchId: 'br-che', productId: 'pr-01', inventoryId: 'iv-01', batchCode: 'LOT-CHE-0101', orderId: 'or-01', type: 'DISPATCH', quantityDelta: -80, unit: 'blocks', date: daysAgoIso(4), actor: 'Suresh Babu', note: 'Dispatched for ORD-2026-001', createdAt: now },
      { id: 'sm-03', refCode: 'MOV-003', branchId: 'br-che', productId: 'pr-02', inventoryId: 'iv-02', batchCode: 'LOT-CHE-0102', type: 'PRODUCTION_ACCEPTED', quantityDelta: 245, unit: 'bags', date: daysAgoIso(4), actor: 'Kavitha Devi', note: 'Accepted into Cold Room B-2', createdAt: now },
      { id: 'sm-04', refCode: 'MOV-004', branchId: 'br-tut', productId: 'pr-05', inventoryId: 'iv-04', batchCode: 'LOT-TUT-0201', type: 'PRODUCTION_ACCEPTED', quantityDelta: 232, unit: 'blocks', date: daysAgoIso(3), actor: 'Saravanan K.', note: 'Accepted into Harbour Vault 1', createdAt: now },
      { id: 'sm-05', refCode: 'MOV-005', branchId: 'br-che', productId: 'pr-01', inventoryId: 'iv-07', batchCode: 'LOT-CHE-0104', type: 'HOLD', quantityDelta: 180, unit: 'blocks', date: daysAgoIso(1), actor: 'Kavitha Devi', note: 'Held pending meter exception note review', createdAt: now },
    ],
    orders: [
      { id: 'or-01', refCode: 'ORD-2026-001', branchId: 'br-che', customerId: 'cu-01', productId: 'pr-01', requestedQty: 80, unit: 'blocks', unitRateSnapshot: 140, reservedQty: 0, actualDispatchQty: 80, reservedInventoryId: 'iv-01', deliveryDate: daysAgoIso(4), deliveryTime: '08:00 AM', assignedVehicleId: 'vh-01', status: 'Dispatched', dispatches: [{ id: 'dp-01', dispatchRef: 'DSP-001', date: daysAgoIso(4), quantity: 80, vehicleId: 'vh-01', inventoryId: 'iv-01', batchCode: 'LOT-CHE-0101', notes: 'Full delivery signed.' }], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-02', refCode: 'ORD-2026-002', branchId: 'br-che', customerId: 'cu-02', productId: 'pr-02', requestedQty: 120, unit: 'bags', unitRateSnapshot: 95, reservedQty: 0, actualDispatchQty: 120, reservedInventoryId: 'iv-02', deliveryDate: daysAgoIso(3), deliveryTime: '11:30 AM', assignedVehicleId: 'vh-02', status: 'Dispatched', dispatches: [{ id: 'dp-02', dispatchRef: 'DSP-002', date: daysAgoIso(3), quantity: 120, vehicleId: 'vh-02', inventoryId: 'iv-02', batchCode: 'LOT-CHE-0102' }], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-03', refCode: 'ORD-2026-003', branchId: 'br-che', customerId: 'cu-06', productId: 'pr-03', requestedQty: 150, unit: 'bags', unitRateSnapshot: 65, reservedQty: 0, actualDispatchQty: 150, reservedInventoryId: 'iv-03', deliveryDate: daysAgoIso(2), deliveryTime: '09:00 AM', assignedVehicleId: 'vh-01', status: 'Dispatched', dispatches: [{ id: 'dp-03', dispatchRef: 'DSP-003', date: daysAgoIso(2), quantity: 150, vehicleId: 'vh-01', inventoryId: 'iv-03', batchCode: 'LOT-CHE-0103' }], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-04', refCode: 'ORD-2026-004', branchId: 'br-tut', customerId: 'cu-04', productId: 'pr-05', requestedQty: 180, unit: 'blocks', unitRateSnapshot: 130, reservedQty: 80, actualDispatchQty: 100, reservedInventoryId: 'iv-04', deliveryDate: daysAgoIso(1), deliveryTime: '06:30 AM', assignedVehicleId: 'vh-03', status: 'Partially Dispatched', dispatches: [{ id: 'dp-04', dispatchRef: 'DSP-004', date: daysAgoIso(1), quantity: 100, vehicleId: 'vh-03', inventoryId: 'iv-04', batchCode: 'LOT-TUT-0201', notes: 'Balance 80 blocks due next slot (OVERDUE).' }], archived: false, notes: 'Overdue partial balance.', createdAt: now, updatedAt: now },
      { id: 'or-05', refCode: 'ORD-2026-005', branchId: 'br-tut', customerId: 'cu-05', productId: 'pr-06', requestedQty: 1300, unit: 'kg', unitRateSnapshot: 4.5, reservedQty: 400, actualDispatchQty: 900, reservedInventoryId: 'iv-05', deliveryDate: daysAgoIso(0), deliveryTime: '02:00 PM', assignedVehicleId: 'vh-04', status: 'Partially Dispatched', dispatches: [{ id: 'dp-05', dispatchRef: 'DSP-005', date: daysAgoIso(1), quantity: 900, vehicleId: 'vh-04', inventoryId: 'iv-05', batchCode: 'LOT-TUT-0202' }], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-06', refCode: 'ORD-2026-006', branchId: 'br-cbe', customerId: 'cu-03', productId: 'pr-08', requestedQty: 90, unit: 'bags', unitRateSnapshot: 40, reservedQty: 0, actualDispatchQty: 90, reservedInventoryId: 'iv-06', deliveryDate: daysAgoIso(1), deliveryTime: '04:00 PM', assignedVehicleId: 'vh-05', status: 'Dispatched', dispatches: [{ id: 'dp-06', dispatchRef: 'DSP-006', date: daysAgoIso(1), quantity: 90, vehicleId: 'vh-05', inventoryId: 'iv-06', batchCode: 'LOT-CBE-0301' }], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-07', refCode: 'ORD-2026-007', branchId: 'br-che', customerId: 'cu-08', productId: 'pr-01', requestedQty: 40, unit: 'blocks', unitRateSnapshot: 140, reservedQty: 40, actualDispatchQty: 0, reservedInventoryId: 'iv-01', deliveryDate: daysAheadIso(1), deliveryTime: '10:00 AM', assignedVehicleId: 'vh-02', status: 'Reserved', dispatches: [], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-08', refCode: 'ORD-2026-008', branchId: 'br-che', customerId: 'cu-02', productId: 'pr-02', requestedQty: 50, unit: 'bags', unitRateSnapshot: 95, reservedQty: 50, actualDispatchQty: 0, reservedInventoryId: 'iv-02', deliveryDate: daysAheadIso(1), deliveryTime: '01:00 PM', assignedVehicleId: 'vh-01', status: 'Reserved', dispatches: [], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-09', refCode: 'ORD-2026-009', branchId: 'br-cbe', customerId: 'cu-07', productId: 'pr-08', requestedQty: 40, unit: 'bags', unitRateSnapshot: 40, reservedQty: 40, actualDispatchQty: 0, reservedInventoryId: 'iv-06', deliveryDate: daysAheadIso(2), deliveryTime: '07:30 AM', assignedVehicleId: 'vh-06', status: 'Reserved', dispatches: [], archived: false, createdAt: now, updatedAt: now },
      { id: 'or-10', refCode: 'ORD-2026-010', branchId: 'br-che', customerId: 'cu-01', productId: 'pr-04', requestedQty: 60, unit: 'bags', unitRateSnapshot: 80, reservedQty: 0, actualDispatchQty: 0, deliveryDate: daysAheadIso(3), deliveryTime: '09:30 AM', status: 'Confirmed', dispatches: [], archived: false, notes: 'Ready to reserve from LOT-CHE-0105.', createdAt: now, updatedAt: now },
    ],
    billings: [
      { id: 'bi-01', refCode: 'BIL-2026-001', branchId: 'br-che', orderId: 'or-01', customerId: 'cu-01', productId: 'pr-01', issueDate: daysAgoIso(4), dueDate: daysAheadIso(10), qty: 80, unit: 'blocks', rate: 140, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 560, deliveryFee: 450, depositAmount: 2000, enteredUtilityCost: 2040, subtotal: 11200, grandTotal: 12210, paidAmount: 12210, balanceAmount: 0, receiptRef: 'RCP-2026-001', payments: [{ id: 'py-01', receiptRef: 'RCP-2026-001', date: daysAgoIso(3), amount: 12210, mode: 'Bank Transfer (Demo)', referenceNote: 'NEFT-DEMO-8821' }], status: 'Paid', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-02', refCode: 'BIL-2026-002', branchId: 'br-che', orderId: 'or-02', customerId: 'cu-02', productId: 'pr-02', issueDate: daysAgoIso(3), dueDate: daysAheadIso(11), qty: 120, unit: 'bags', rate: 95, discountAmount: 200, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 560, deliveryFee: 350, depositAmount: 0, enteredUtilityCost: 1530, subtotal: 11200, grandTotal: 12110, paidAmount: 6000, balanceAmount: 6110, receiptRef: 'RCP-2026-002', payments: [{ id: 'py-02', receiptRef: 'RCP-2026-002', date: daysAgoIso(2), amount: 6000, mode: 'UPI (Demo)', referenceNote: 'UPI-DEMO-4402' }], status: 'Partially Paid', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-03', refCode: 'BIL-2026-003', branchId: 'br-che', orderId: 'or-03', customerId: 'cu-06', productId: 'pr-03', issueDate: daysAgoIso(2), dueDate: daysAheadIso(12), qty: 150, unit: 'bags', rate: 65, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 487.5, deliveryFee: 300, depositAmount: 0, enteredUtilityCost: 1530, subtotal: 9750, grandTotal: 10537.5, paidAmount: 10537.5, balanceAmount: 0, receiptRef: 'RCP-2026-003', payments: [{ id: 'py-03', receiptRef: 'RCP-2026-003', date: daysAgoIso(1), amount: 10537.5, mode: 'Cash', referenceNote: 'Counter receipt' }], status: 'Paid', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-04', refCode: 'BIL-2026-004', branchId: 'br-tut', orderId: 'or-04', customerId: 'cu-04', productId: 'pr-05', issueDate: daysAgoIso(1), dueDate: daysAheadIso(13), qty: 100, unit: 'blocks', rate: 130, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 650, deliveryFee: 600, depositAmount: 3000, enteredUtilityCost: 2550, subtotal: 13000, grandTotal: 14250, paidAmount: 5000, balanceAmount: 9250, receiptRef: 'RCP-2026-004', payments: [{ id: 'py-04', receiptRef: 'RCP-2026-004', date: daysAgoIso(1), amount: 5000, mode: 'Bank Transfer (Demo)', referenceNote: 'RTGS-DEMO-1102' }], status: 'Partially Paid', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-05', refCode: 'BIL-2026-005', branchId: 'br-tut', orderId: 'or-05', customerId: 'cu-05', productId: 'pr-06', issueDate: daysAgoIso(1), dueDate: daysAheadIso(14), qty: 900, unit: 'kg', rate: 4.5, discountAmount: 50, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 200, deliveryFee: 400, depositAmount: 0, enteredUtilityCost: 1147.5, subtotal: 4000, grandTotal: 4600, paidAmount: 0, balanceAmount: 4600, receiptRef: 'PENDING', payments: [], status: 'Posted', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-06', refCode: 'BIL-2026-006', branchId: 'br-cbe', orderId: 'or-06', customerId: 'cu-03', productId: 'pr-08', issueDate: daysAgoIso(1), dueDate: daysAheadIso(13), qty: 90, unit: 'bags', rate: 40, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 180, deliveryFee: 250, depositAmount: 0, enteredUtilityCost: 765, subtotal: 3600, grandTotal: 4030, paidAmount: 4030, balanceAmount: 0, receiptRef: 'RCP-2026-006', payments: [{ id: 'py-05', receiptRef: 'RCP-2026-006', date: daysAgoIso(0), amount: 4030, mode: 'UPI (Demo)', referenceNote: 'UPI-DEMO-9001' }], status: 'Paid', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-07', refCode: 'BIL-2026-007', branchId: 'br-che', orderId: 'or-07', customerId: 'cu-08', productId: 'pr-01', issueDate: daysAgoIso(0), dueDate: daysAheadIso(15), qty: 40, unit: 'blocks', rate: 140, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 280, deliveryFee: 300, depositAmount: 1000, enteredUtilityCost: 1020, subtotal: 5600, grandTotal: 6180, paidAmount: 0, balanceAmount: 6180, receiptRef: 'DRAFT', payments: [], status: 'Draft', archived: false, createdAt: now, updatedAt: now },
      { id: 'bi-08', refCode: 'BIL-2026-008', branchId: 'br-che', orderId: 'or-08', customerId: 'cu-02', productId: 'pr-02', issueDate: daysAgoIso(0), dueDate: daysAheadIso(15), qty: 50, unit: 'bags', rate: 95, discountAmount: 0, taxRatePercent: 5, taxLabel: 'GST (Demo)', taxAmount: 237.5, deliveryFee: 200, depositAmount: 0, enteredUtilityCost: 637.5, subtotal: 4750, grandTotal: 5187.5, paidAmount: 0, balanceAmount: 5187.5, receiptRef: 'DRAFT', payments: [], status: 'Draft', archived: false, createdAt: now, updatedAt: now },
    ],
    communications: [
      { id: 'cm-01', refCode: 'MSG-2026-001', branchId: 'br-che', eventType: 'Dispatch Ready', recipientAlias: 'Coromandel Seafood (Senthil K.)', channel: 'WhatsApp Demo', linkedRef: 'ORD-2026-001', message: 'Demo Notice: Order ORD-2026-001 dispatched via Insulated Van 01. Qty dispatched: 80 blocks. — LEO IcePlant', status: 'Simulated Sent', createdAt: now, updatedAt: now },
      { id: 'cm-02', refCode: 'MSG-2026-002', branchId: 'br-che', eventType: 'Payment Reminder', recipientAlias: 'Marina Grand Catering (Priya R.)', channel: 'WhatsApp Demo', linkedRef: 'BIL-2026-002', message: 'Demo Notice: Payment reminder for Invoice BIL-2026-002. Outstanding balance: ₹6,110.00. — LEO IcePlant', status: 'Draft', createdAt: now, updatedAt: now },
      { id: 'cm-03', refCode: 'MSG-2026-003', branchId: 'br-tut', eventType: 'Order Reserved', recipientAlias: 'Pearl City Fisheries (Selvam V.)', channel: 'WhatsApp Demo', linkedRef: 'ORD-2026-004', message: 'Demo Notice: Balance 80 blocks for ORD-2026-004 reserved in Harbour Vault 1. Please confirm dispatch slot.', status: 'Draft', createdAt: now, updatedAt: now },
      { id: 'cm-04', refCode: 'MSG-2026-004', branchId: 'br-che', eventType: 'Stock Hold Alert', recipientAlias: 'Shift Supervisor (Vigneshwaran S.)', channel: 'Local Notice', linkedRef: 'LOT-CHE-0104', message: 'Local Hold Notice: Batch LOT-CHE-0104 (180 blocks) placed in Hold Bay A-H pending meter exception review.', status: 'Simulated Sent', createdAt: now, updatedAt: now },
    ],
    auditLog: [
      { id: 'au-01', timestamp: now, actorName: 'Aravind Natarajan', actorRole: 'super_admin', branchId: 'br-che', module: 'meters', action: 'EXCEPTION_FLAGGED', entityRef: 'BCH-2026-007', summary: 'Flagged high electricity delta (4.00 kWh/block) on LOT-CHE-0104 for manual review.' },
      { id: 'au-02', timestamp: now, actorName: 'Kavitha Devi', actorRole: 'stock_clerk', branchId: 'br-che', module: 'inventory', action: 'HOLD_APPLIED', entityRef: 'INV-2026-007', summary: 'Placed 180 blocks from LOT-CHE-0104 on manual hold.' },
      { id: 'au-03', timestamp: now, actorName: 'Suresh Babu', actorRole: 'delivery_coordinator', branchId: 'br-tut', module: 'orders', action: 'PARTIAL_DISPATCH', entityRef: 'ORD-2026-004', summary: 'Dispatched 100 of 180 blocks; 80 blocks remain reserved and overdue.' },
      { id: 'au-04', timestamp: now, actorName: 'Anitha Rajendran', actorRole: 'accounts', branchId: 'br-che', module: 'billing', action: 'PAYMENT_RECORDED', entityRef: 'BIL-2026-001', summary: 'Recorded demo bank transfer ₹12,210.00 (RCP-2026-001).' },
    ],
  };
}
