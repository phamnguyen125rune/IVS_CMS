export interface ListFilterValidationResult {
  valid: boolean;
  message?: string;
}

export interface ValidatableListSearchField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'number';
  min?: string | number;
  max?: string | number;
  validate?: (value: string, values: Record<string, string>) => string | null;
}

function padTwo(value: number) {
  return String(value).padStart(2, '0');
}

export function formatLocalDateInput(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

/**
 * Trả về khoảng ngày mặc định cho bộ lọc thời gian:
 * - `toDate`: ngày hiện tại
 * - `fromDate`: lùi về đúng 1 tháng so với ngày hiện tại (tự kẹp cuối tháng nếu cần)
 */
export function getDefaultDateRange(): { fromDate: string; toDate: string } {
  const today = new Date();
  const targetYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const targetMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
  const maxDayInPrevMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const fromDay = Math.min(today.getDate(), maxDayInPrevMonth);
  const from = new Date(targetYear, targetMonth, fromDay);

  return {
    fromDate: formatLocalDateInput(from),
    toDate: formatLocalDateInput(today),
  };
}

export function isValidDateInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
  );
}

export function isValidTime24h(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed);
}

export function validatePositiveInteger(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
    return `${label} phải là số nguyên dương.`;
  }
  return null;
}

export function validateHttpStatusCode(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{3}$/.test(trimmed)) {
    return 'Mã HTTP phải gồm 3 chữ số (ví dụ: 200, 404, 500).';
  }
  return null;
}

/**
 * Hàm kiểm tra tập trung cho mọi bộ lọc trong `ListSearchFilters`:
 * - Ngày hợp lệ & cặp `fromDate` <= `toDate`
 * - Giờ hợp lệ (`fromTime`, `toTime` định dạng HH:mm) & `fromTime` <= `toTime` khi cùng ngày
 * - Trường số hợp lệ, nằm trong `[min, max]` & cặp `minSize` <= `maxSize`
 * - Validation tùy chỉnh theo từng trường (`field.validate`)
 */
export function validateListFilters(
  fields: ValidatableListSearchField[],
  values: Record<string, string>
): ListFilterValidationResult {
  const fieldMap = new Map(fields.map((field) => [field.name, field]));

  for (const field of fields) {
    const rawValue = (values[field.name] ?? '').trim();

    if (field.type === 'date' && rawValue) {
      if (!isValidDateInput(rawValue)) {
        return { valid: false, message: `${field.label} không đúng định dạng ngày hợp lệ.` };
      }
    }

    if (field.type === 'number' && rawValue) {
      const parsed = Number(rawValue);
      if (!Number.isFinite(parsed)) {
        return { valid: false, message: `${field.label} phải là số hợp lệ.` };
      }
      if (field.min !== undefined && parsed < Number(field.min)) {
        return {
          valid: false,
          message: `${field.label} không được nhỏ hơn ${field.min}.`,
        };
      }
      if (field.max !== undefined && parsed > Number(field.max)) {
        return {
          valid: false,
          message: `${field.label} không được lớn hơn ${field.max}.`,
        };
      }
    }

    if (field.validate) {
      const customError = field.validate(values[field.name] ?? '', values);
      if (customError) {
        return { valid: false, message: customError };
      }
    }
  }

  // Kiểm tra cặp khoảng ngày (fromDate / toDate)
  const fromDate = (values.fromDate ?? '').trim();
  const toDate = (values.toDate ?? '').trim();
  if (fromDate && toDate && fromDate > toDate) {
    const fromLabel = fieldMap.get('fromDate')?.label || 'Từ ngày';
    const toLabel = fieldMap.get('toDate')?.label || 'Đến ngày';
    return { valid: false, message: `${fromLabel} không được lớn hơn ${toLabel}.` };
  }

  // Kiểm tra cặp khoảng giờ (fromTime / toTime) nếu có
  if (fieldMap.has('fromTime') || fieldMap.has('toTime')) {
    const fromTime = (values.fromTime ?? '').trim();
    const toTime = (values.toTime ?? '').trim();
    if (fromTime && !isValidTime24h(fromTime)) {
      return { valid: false, message: 'Từ giờ không đúng định dạng HH:mm (ví dụ: 09:30).' };
    }
    if (toTime && !isValidTime24h(toTime)) {
      return { valid: false, message: 'Đến giờ không đúng định dạng HH:mm (ví dụ: 17:30).' };
    }
    if (fromTime && toTime && (!fromDate || !toDate || fromDate === toDate) && fromTime > toTime) {
      return { valid: false, message: 'Từ giờ không được lớn hơn Đến giờ.' };
    }
  }

  // Kiểm tra cặp khoảng kích thước (minSize / maxSize) nếu có
  if (fieldMap.has('minSize') || fieldMap.has('maxSize')) {
    const rawMin = (values.minSize ?? '').trim();
    const rawMax = (values.maxSize ?? '').trim();
    if (rawMin && rawMax && Number(rawMin) > Number(rawMax)) {
      return {
        valid: false,
        message: 'Kích thước tối thiểu không được lớn hơn kích thước tối đa.',
      };
    }
  }

  return { valid: true };
}
