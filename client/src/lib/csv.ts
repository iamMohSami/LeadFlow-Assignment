export function parseCsv(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const csvData = e.target?.result as string;
      if (!csvData) {
        reject(new Error('Failed to read file'));
        return;
      }
      
      // Basic validation
      const lines = csvData.trim().split('\n');
      if (lines.length < 2) {
        reject(new Error('CSV file must contain at least a header row and one data row'));
        return;
      }
      
      if (lines.length > 201) { // 1 header + 200 data rows
        reject(new Error('CSV file cannot contain more than 200 data rows'));
        return;
      }
      
      // Validate headers
      const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
      const requiredHeaders = ['fullname', 'phone', 'city', 'propertytype', 'purpose', 'timeline', 'source'];
      
      for (const required of requiredHeaders) {
        if (!headers.includes(required)) {
          reject(new Error(`Missing required header: ${required}`));
          return;
        }
      }
      
      resolve(csvData);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
}

export function generateCsvTemplate(): string {
  const headers = [
    'fullName',
    'email',
    'phone',
    'city',
    'propertyType',
    'bhk',
    'purpose',
    'budgetMin',
    'budgetMax',
    'timeline',
    'source',
    'notes',
    'tags',
    'status'
  ];
  
  const sampleData = [
    [
      'John Doe',
      'john@email.com',
      '9876543210',
      'Chandigarh',
      'Apartment',
      '2',
      'Buy',
      '2500000',
      '3500000',
      '0-3m',
      'Website',
      'First time buyer looking for 2BHK',
      'first-time-buyer,urgent',
      'New'
    ],
    [
      'Jane Smith',
      'jane@email.com',
      '8765432109',
      'Mohali',
      'Villa',
      '3',
      'Buy',
      '5000000',
      '7500000',
      '3-6m',
      'Referral',
      'Looking for spacious villa with garden',
      'premium,family',
      'Qualified'
    ]
  ];
  
  const csv = [headers.join(',')];
  sampleData.forEach(row => {
    csv.push(row.map(cell => `"${cell}"`).join(','));
  });
  
  return csv.join('\n');
}

export function validateCsvRow(row: Record<string, any>): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Required fields validation
  if (!row.fullName || row.fullName.length < 2) {
    errors.push('Full name is required and must be at least 2 characters');
  }
  
  if (!row.phone || !/^[0-9]{10,15}$/.test(row.phone.replace(/\s+/g, ''))) {
    errors.push('Phone number must be 10-15 digits');
  }
  
  if (!row.city) {
    errors.push('City is required');
  }
  
  if (!row.propertyType) {
    errors.push('Property type is required');
  }
  
  if (!row.purpose) {
    errors.push('Purpose is required');
  }
  
  if (!row.timeline) {
    errors.push('Timeline is required');
  }
  
  if (!row.source) {
    errors.push('Source is required');
  }
  
  // Email validation (if provided)
  if (row.email && row.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
    errors.push('Invalid email format');
  }
  
  // Budget validation
  if (row.budgetMin && row.budgetMax) {
    const min = parseFloat(row.budgetMin);
    const max = parseFloat(row.budgetMax);
    if (!isNaN(min) && !isNaN(max) && max < min) {
      errors.push('Budget max must be greater than or equal to budget min');
    }
  }
  
  // BHK validation for apartments and villas
  if ((row.propertyType === 'Apartment' || row.propertyType === 'Villa') && !row.bhk) {
    errors.push('BHK is required for apartments and villas');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
