export const initialCustomers = [
  {
    id: 1,
    name: 'Priya Sharma',
    avatar: 'PS',
    gender: 'FEMALE',
    phone: '+91 98201 11223',
    email: 'priya.sharma@gmail.com',
    measurementsCount: 1,
    ordersCount: 4,
    totalSpend: 18500,
    isFavorite: true,
    measurements: [
      {
        id: 'M-101',
        dressType: 'Blouse',
        version: 'Version 1',
        date: '10 Jan 2024',
        recordedCount: 9,
        note: 'Regular fit preferred',
        values: {
          bust: 36,
          waist: 30,
          frontLength: 14,
          shoulder: 14.5,
          sleeve: 10,
          armHole: 16,
          frontNeck: 7,
          backNeck: 8.5
        }
      }
    ]
  },
  {
    id: 2,
    name: 'Anita Desai',
    avatar: 'AD',
    gender: 'FEMALE',
    phone: '+91 98112 44556',
    email: 'anita.desai@outlook.com',
    measurementsCount: 2,
    ordersCount: 6,
    totalSpend: 24000,
    isFavorite: true,
    measurements: [
      {
        id: 'M-102',
        dressType: 'Blouse',
        version: 'Version 1',
        date: '01 Mar 2024',
        recordedCount: 9,
        note: 'Padded princess cut with boat neck',
        values: {
          bust: 38,
          waist: 32,
          frontLength: 15,
          shoulder: 15,
          sleeve: 11,
          armHole: 17,
          frontNeck: 6.5,
          backNeck: 9
        }
      },
      {
        id: 'M-103',
        dressType: 'Suit',
        version: 'Version 1',
        date: '25 Jun 2026',
        recordedCount: 8,
        note: 'Straight cut pant suit',
        values: {
          chest: 38,
          waist: 32,
          hip: 40,
          shoulder: 15.5,
          sleeve: 22,
          length: 42,
          bottomWaist: 32,
          bottomLength: 38
        }
      }
    ]
  },
  {
    id: 3,
    name: 'Kavitha Rao',
    avatar: 'KR',
    gender: 'FEMALE',
    phone: '+91 97400 33221',
    email: 'kavitha.rao@heritage.in',
    measurementsCount: 2,
    ordersCount: 5,
    totalSpend: 19500,
    isFavorite: false,
    measurements: [
      {
        id: 'M-104',
        dressType: 'Kurti',
        version: 'Version 1',
        date: '10 Jun 2026',
        recordedCount: 7,
        note: 'A-line silhouette with side slit',
        values: {
          chest: 36,
          waist: 31,
          hip: 39,
          shoulder: 14.5,
          sleeve: 16,
          length: 44,
          neck: 6.5
        }
      },
      {
        id: 'M-105',
        dressType: 'Blouse',
        version: 'Version 1',
        date: '09 Aug 2026',
        recordedCount: 9,
        note: 'Deep round back with doris',
        values: {
          bust: 36,
          waist: 30,
          frontLength: 14.5,
          shoulder: 14,
          sleeve: 10.5,
          armHole: 16,
          frontNeck: 7,
          backNeck: 10
        }
      }
    ]
  },
  {
    id: 4,
    name: 'Rajesh Singhania',
    avatar: 'RS',
    gender: 'MALE',
    phone: '+91 98201 55432',
    email: 'r.singhania@heritage.in',
    measurementsCount: 2,
    ordersCount: 8,
    totalSpend: 28500,
    isFavorite: true,
    measurements: [
      {
        id: 'M-106',
        dressType: 'Suit',
        version: 'Version 1',
        date: '15 Jan 2024',
        recordedCount: 9,
        note: 'Custom 2-piece tailored fit',
        values: {
          chest: 40,
          waist: 32,
          shoulder: 18.5,
          sleeve: 25.5,
          length: 30,
          hip: 38,
          neck: 16
        }
      },
      {
        id: 'M-107',
        dressType: 'Shirt',
        version: 'Version 1',
        date: '18 Feb 2024',
        recordedCount: 7,
        note: 'Italian spread collar',
        values: {
          chest: 39.5,
          waist: 32,
          shoulder: 18,
          sleeve: 25,
          neck: 16,
          length: 29.5
        }
      }
    ]
  },
  {
    id: 5,
    name: 'Marcus Sterling',
    avatar: 'MS',
    gender: 'MALE',
    phone: '+44 7700 900142',
    email: 'm.sterling@mayfair.co.uk',
    measurementsCount: 2,
    ordersCount: 5,
    totalSpend: 14200,
    isFavorite: false,
    measurements: [
      {
        id: 'M-108',
        dressType: 'Suit',
        version: 'Version 1',
        date: '12 Feb 2024',
        recordedCount: 8,
        note: 'Classic English Savile Row cut',
        values: {
          chest: 42,
          waist: 34,
          shoulder: 19,
          sleeve: 26,
          length: 31,
          hip: 40
        }
      },
      {
        id: 'M-109',
        dressType: 'Trousers',
        version: 'Version 1',
        date: '15 Mar 2024',
        recordedCount: 6,
        note: 'High-waist double pleat trousers',
        values: {
          waist: 34,
          hip: 41,
          length: 41,
          inseam: 31,
          thigh: 25,
          bottom: 16
        }
      }
    ]
  },
  {
    id: 6,
    name: 'Elena Rostova',
    avatar: 'ER',
    gender: 'FEMALE',
    phone: '+33 6 12 34 56 78',
    email: 'elena.rostova@paris.fr',
    measurementsCount: 2,
    ordersCount: 6,
    totalSpend: 22400,
    isFavorite: true,
    measurements: [
      {
        id: 'M-110',
        dressType: 'Lehenga',
        version: 'Version 1',
        date: '20 Apr 2024',
        recordedCount: 8,
        note: 'Heavy bridal flared lehenga with blouse',
        values: {
          bust: 35,
          waist: 28,
          hip: 37,
          lehengaLength: 42,
          blouseLength: 14,
          shoulder: 14,
          sleeve: 12
        }
      },
      {
        id: 'M-111',
        dressType: 'Kurti',
        version: 'Version 1',
        date: '05 May 2024',
        recordedCount: 7,
        note: 'Straight cotton summer kurti',
        values: {
          chest: 35,
          waist: 29,
          hip: 38,
          shoulder: 14,
          sleeve: 17,
          length: 43
        }
      }
    ]
  },
  {
    id: 7,
    name: 'Amara Al-Mansoor',
    avatar: 'AA',
    gender: 'FEMALE',
    phone: '+971 50 123 4567',
    email: 'amara.almansoor@dubai.ae',
    measurementsCount: 2,
    ordersCount: 9,
    totalSpend: 54000,
    isFavorite: true,
    measurements: [
      {
        id: 'M-112',
        dressType: 'Suit',
        version: 'Version 1',
        date: '10 Jan 2024',
        recordedCount: 8,
        note: 'Silk blend evening pant suit',
        values: {
          chest: 37,
          waist: 30,
          hip: 39,
          shoulder: 15,
          sleeve: 23,
          length: 40,
          bottomLength: 39
        }
      },
      {
        id: 'M-113',
        dressType: 'Blouse',
        version: 'Version 2',
        date: '14 May 2024',
        recordedCount: 9,
        note: 'Sweetheart neck blouse with sheer back',
        values: {
          bust: 37,
          waist: 30,
          frontLength: 15,
          shoulder: 14.5,
          sleeve: 11,
          armHole: 16.5,
          frontNeck: 7,
          backNeck: 9.5
        }
      }
    ]
  },
  {
    id: 8,
    name: 'Vikramaditya Roy',
    avatar: 'VR',
    gender: 'MALE',
    phone: '+91 98112 33445',
    email: 'v.roy@calcutta-club.in',
    measurementsCount: 2,
    ordersCount: 7,
    totalSpend: 31200,
    isFavorite: true,
    measurements: [
      {
        id: 'M-114',
        dressType: 'Sherwani',
        version: 'Version 1',
        date: '02 Feb 2024',
        recordedCount: 8,
        note: 'Royal velvet jodhpuri sherwani',
        values: {
          chest: 41,
          waist: 33,
          shoulder: 19,
          sleeve: 26,
          length: 44,
          neck: 16.5,
          hip: 40
        }
      },
      {
        id: 'M-115',
        dressType: 'Safari Suit',
        version: 'Version 1',
        date: '18 Apr 2024',
        recordedCount: 8,
        note: 'Classic safari short-sleeve suit',
        values: {
          chest: 41,
          waist: 34,
          shoulder: 19,
          sleeve: 12,
          length: 30,
          bottomLength: 40
        }
      }
    ]
  },
  {
    id: 9,
    name: 'Pooja Mehta',
    avatar: 'PM',
    gender: 'FEMALE',
    phone: '+91 99204 88712',
    email: 'pooja.mehta@studio.in',
    measurementsCount: 2,
    ordersCount: 11,
    totalSpend: 42000,
    isFavorite: true,
    measurements: [
      {
        id: 'M-116',
        dressType: 'Blouse',
        version: 'Version 1',
        date: '28 Jan 2024',
        recordedCount: 9,
        note: 'High collar sleeveless blouse',
        values: {
          bust: 36,
          waist: 29,
          frontLength: 14,
          shoulder: 14,
          armHole: 15.5,
          frontNeck: 4,
          backNeck: 4
        }
      },
      {
        id: 'M-117',
        dressType: 'Kurti',
        version: 'Version 2',
        date: '16 Jun 2024',
        recordedCount: 7,
        note: 'Anarkali flared dress kurti',
        values: {
          chest: 36,
          waist: 30,
          hip: 38,
          shoulder: 14.5,
          sleeve: 18,
          length: 48
        }
      }
    ]
  },
  {
    id: 10,
    name: 'Alexander Wright',
    avatar: 'AW',
    gender: 'MALE',
    phone: '+44 161 832 9000',
    email: 'a.wright@manchester.co.uk',
    measurementsCount: 1,
    ordersCount: 4,
    totalSpend: 16500,
    isFavorite: false,
    measurements: [
      {
        id: 'M-118',
        dressType: 'Shirt',
        version: 'Version 1',
        date: '08 Mar 2024',
        recordedCount: 7,
        note: 'Slim fit oxford button-down',
        values: {
          chest: 40,
          waist: 33,
          shoulder: 18.5,
          sleeve: 25.5,
          neck: 16,
          length: 30
        }
      }
    ]
  }
]

export default initialCustomers

export const initialOrders = [
  {
    id: 'ORD-8492',
    customerId: 4,
    clientName: 'Rajesh Singhania',
    clientAvatar: 'RS',
    clientPhone: '+91 98201 55432',
    clientEmail: 'r.singhania@heritage.in',
    isUrgent: true,
    isCompleted: false,
    stage: 'trial',
    stageLabel: 'Trial & Fitting',
    deliveryDate: '2026-08-28',
    dateCreated: '2026-08-20',
    tailorLead: 'Master Antonio',
    items: [
      { id: 1, dressType: 'Sherwani', name: 'Hand-Embroidered Velvet Sherwani', fabric: 'Benares Mulberry Silk Velvet', qty: 1, price: 3800, notes: 'Zari embroidery with antique buttons' },
      { id: 2, dressType: 'Trousers', name: 'Silk Churidar Pajama', fabric: 'Raw Silk', qty: 1, price: 900, notes: 'Comfort waist pleated line' }
    ],
    totalPrice: 4700,
    advancePayment: 2500,
    paymentMethod: 'UPI',
    paymentStatus: 'Partial',
    designImages: [
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1558769132-cb1aea458e5e?auto=format&fit=crop&w=400&q=80'
    ],
    notes: 'Client requested fitting on Aug 28. Deliver in luxury velvet bag.'
  },
  {
    id: 'ORD-8491',
    customerId: 1,
    clientName: 'Priya Sharma',
    clientAvatar: 'PS',
    clientPhone: '+91 98201 11223',
    clientEmail: 'priya.sharma@gmail.com',
    isUrgent: false,
    isCompleted: true,
    stage: 'completed',
    stageLabel: 'Completed & Delivered',
    deliveryDate: '2026-09-02',
    dateCreated: '2026-08-22',
    tailorLead: 'Meera Patel',
    items: [
      { id: 1, dressType: 'Kurti', name: 'Silk Anarkali Kurti', fabric: 'Chanderi Silk', qty: 1, price: 2400, notes: 'Sweetheart neck with gota patti' },
      { id: 2, dressType: 'Plazo', name: 'Flared Silk Plazo', fabric: 'Matching Chanderi Silk', qty: 1, price: 1200, notes: 'Wide leg flare with gold border' }
    ],
    totalPrice: 3600,
    advancePayment: 3600,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    designImages: [
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80'
    ],
    notes: 'Full payment received via GPay UPI.'
  },
  {
    id: 'ORD-8490',
    customerId: 6,
    clientName: 'Elena Rostova',
    clientAvatar: 'ER',
    clientPhone: '+33 6 12 34 56 78',
    clientEmail: 'elena.rostova@paris.fr',
    isUrgent: true,
    isCompleted: false,
    stage: 'ready',
    stageLabel: 'Ready for Pickup',
    deliveryDate: '2026-08-25',
    dateCreated: '2026-08-18',
    tailorLead: 'Chloe Dubois',
    items: [
      { id: 1, dressType: 'Lehenga', name: 'Duchess Silk Evening Gown', fabric: 'French Silk Duchess', qty: 1, price: 4200, notes: 'Trail gown with corseted waist' }
    ],
    totalPrice: 4200,
    advancePayment: 2000,
    paymentMethod: 'Cash',
    paymentStatus: 'Partial',
    designImages: [
      'https://images.unsplash.com/photo-1558769132-cb1aea458e5e?auto=format&fit=crop&w=400&q=80'
    ],
    notes: 'Urgent delivery for Paris Fashion Gala event.'
  },
  {
    id: 'ORD-8489',
    customerId: 5,
    clientName: 'Marcus Sterling',
    clientAvatar: 'MS',
    clientPhone: '+44 7700 900142',
    clientEmail: 'm.sterling@mayfair.co.uk',
    isUrgent: false,
    isCompleted: false,
    stage: 'cutting',
    stageLabel: 'Cutting & Pattern',
    deliveryDate: '2026-09-10',
    dateCreated: '2026-08-23',
    tailorLead: 'Master Antonio',
    items: [
      { id: 1, dressType: 'Suit', name: 'Super 150s Navy Tuxedo', fabric: 'Dormeuil Royal Opera Wool', qty: 1, price: 2800, notes: 'Satin peak lapel' }
    ],
    totalPrice: 2800,
    advancePayment: 1400,
    paymentMethod: 'UPI',
    paymentStatus: 'Partial',
    designImages: [],
    notes: 'Initial fitting on Sept 4.'
  }
]

export const getStoredCustomers = () => {
  const data = localStorage.getItem('tailor_customers')
  if (data) {
    try {
      return JSON.parse(data)
    } catch {
      return initialCustomers
    }
  }
  return initialCustomers
}

export const saveStoredCustomers = (customers) => {
  localStorage.setItem('tailor_customers', JSON.stringify(customers))
}

export const getStoredOrders = () => {
  const data = localStorage.getItem('tailor_orders')
  if (data) {
    try {
      return JSON.parse(data)
    } catch {
      return initialOrders
    }
  }
  return initialOrders
}

export const saveStoredOrders = (orders) => {
  localStorage.setItem('tailor_orders', JSON.stringify(orders))
}

export const initialFittings = [
  {
    id: 'TR-101',
    orderId: 'ORD-8492',
    clientName: 'Rajesh Singhania',
    garment: 'Sherwani & Trousers',
    tailorLead: 'Master Antonio',
    date: '2026-08-25',
    time: '04:00 PM',
    status: 'Scheduled',
    type: 'First Trial'
  },
  {
    id: 'TR-102',
    orderId: 'ORD-8491',
    clientName: 'Priya Sharma',
    garment: 'Kurti & Plazo',
    tailorLead: 'Meera Patel',
    date: '2026-08-28',
    time: '02:30 PM',
    status: 'Confirmed',
    type: 'Final Trial & Delivery'
  },
  {
    id: 'TR-103',
    orderId: 'ORD-8490',
    clientName: 'Elena Rostova',
    garment: 'Lehenga Gown',
    tailorLead: 'Chloe Dubois',
    date: '2026-08-24',
    time: '11:00 AM',
    status: 'Scheduled',
    type: 'Canvassing Trial'
  }
]

export const getStoredFittings = () => {
  const data = localStorage.getItem('tailor_fittings')
  if (data) {
    try {
      return JSON.parse(data)
    } catch {
      return initialFittings
    }
  }
  return initialFittings
}

export const saveStoredFittings = (fittings) => {
  localStorage.setItem('tailor_fittings', JSON.stringify(fittings))
}

export const initialMeasurementTemplates = {
  Blouse: ['Bust', 'Waist', 'Front Length', 'Shoulder', 'Sleeve', 'Arm Hole', 'Front Neck', 'Back Neck'],
  Kurti: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
  Suit: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Bottom Waist', 'Bottom Length'],
  Shirt: ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Neck', 'Length'],
  Trousers: ['Waist', 'Hip', 'Length', 'Inseam', 'Thigh', 'Bottom'],
  Sherwani: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
  Lehenga: ['Bust', 'Waist', 'Hip', 'Lehenga Length', 'Blouse Length', 'Shoulder', 'Sleeve'],
  Plazo: ['Waist', 'Hip', 'Length', 'Bottom Flare'],
  'Safari Suit': ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Length', 'Bottom Length']
}

export const getStoredMeasurementTemplates = () => {
  const data = localStorage.getItem('tailor_measurement_templates')
  if (data) {
    try {
      return JSON.parse(data)
    } catch {
      return initialMeasurementTemplates
    }
  }
  return initialMeasurementTemplates
}

export const saveStoredMeasurementTemplates = (templates) => {
  localStorage.setItem('tailor_measurement_templates', JSON.stringify(templates))
}
