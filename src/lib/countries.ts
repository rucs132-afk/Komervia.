export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  currency: string;
  currencySymbol: string;
  defaultTimezone: string;
  timezones?: string[];
}

export const COUNTRIES: CountryOption[] = [
  {
    code: "DO",
    name: "República Dominicana",
    flag: "🇩🇴",
    dialCode: "1",
    currency: "DOP",
    currencySymbol: "RD$",
    defaultTimezone: "America/Santo_Domingo",
  },
  {
    code: "MX",
    name: "México",
    flag: "🇲🇽",
    dialCode: "52",
    currency: "MXN",
    currencySymbol: "MX$",
    defaultTimezone: "America/Mexico_City",
    timezones: [
      "America/Mexico_City",
      "America/Monterrey",
      "America/Cancun",
      "America/Chihuahua",
      "America/Hermosillo",
      "America/Tijuana",
    ],
  },
  {
    code: "CO",
    name: "Colombia",
    flag: "🇨🇴",
    dialCode: "57",
    currency: "COP",
    currencySymbol: "COP$",
    defaultTimezone: "America/Bogota",
  },
  {
    code: "AR",
    name: "Argentina",
    flag: "🇦🇷",
    dialCode: "54",
    currency: "ARS",
    currencySymbol: "ARS$",
    defaultTimezone: "America/Argentina/Buenos_Aires",
    timezones: [
      "America/Argentina/Buenos_Aires",
      "America/Argentina/Cordoba",
      "America/Argentina/Mendoza",
      "America/Argentina/Salta",
    ],
  },
  {
    code: "CL",
    name: "Chile",
    flag: "🇨🇱",
    dialCode: "56",
    currency: "CLP",
    currencySymbol: "CLP$",
    defaultTimezone: "America/Santiago",
    timezones: ["America/Santiago", "America/Punta_Arenas"],
  },
  {
    code: "PE",
    name: "Perú",
    flag: "🇵🇪",
    dialCode: "51",
    currency: "PEN",
    currencySymbol: "S/",
    defaultTimezone: "America/Lima",
  },
  {
    code: "EC",
    name: "Ecuador",
    flag: "🇪🇨",
    dialCode: "593",
    currency: "USD",
    currencySymbol: "US$",
    defaultTimezone: "America/Guayaquil",
    timezones: ["America/Guayaquil", "Pacific/Galapagos"],
  },
  {
    code: "PA",
    name: "Panamá",
    flag: "🇵🇦",
    dialCode: "507",
    currency: "PAB",
    currencySymbol: "B/.",
    defaultTimezone: "America/Panama",
  },
  {
    code: "CR",
    name: "Costa Rica",
    flag: "🇨🇷",
    dialCode: "506",
    currency: "CRC",
    currencySymbol: "₡",
    defaultTimezone: "America/Costa_Rica",
  },
  {
    code: "GT",
    name: "Guatemala",
    flag: "🇬🇹",
    dialCode: "502",
    currency: "GTQ",
    currencySymbol: "Q",
    defaultTimezone: "America/Guatemala",
  },
  {
    code: "SV",
    name: "El Salvador",
    flag: "🇸🇻",
    dialCode: "503",
    currency: "USD",
    currencySymbol: "US$",
    defaultTimezone: "America/El_Salvador",
  },
  {
    code: "HN",
    name: "Honduras",
    flag: "🇭🇳",
    dialCode: "504",
    currency: "HNL",
    currencySymbol: "L",
    defaultTimezone: "America/Tegucigalpa",
  },
  {
    code: "NI",
    name: "Nicaragua",
    flag: "🇳🇮",
    dialCode: "505",
    currency: "NIO",
    currencySymbol: "C$",
    defaultTimezone: "America/Managua",
  },
  {
    code: "BO",
    name: "Bolivia",
    flag: "🇧🇴",
    dialCode: "591",
    currency: "BOB",
    currencySymbol: "Bs",
    defaultTimezone: "America/La_Paz",
  },
  {
    code: "PY",
    name: "Paraguay",
    flag: "🇵🇾",
    dialCode: "595",
    currency: "PYG",
    currencySymbol: "₲",
    defaultTimezone: "America/Asuncion",
  },
  {
    code: "UY",
    name: "Uruguay",
    flag: "🇺🇾",
    dialCode: "598",
    currency: "UYU",
    currencySymbol: "$U",
    defaultTimezone: "America/Montevideo",
  },
  {
    code: "VE",
    name: "Venezuela",
    flag: "🇻🇪",
    dialCode: "58",
    currency: "USD",
    currencySymbol: "US$",
    defaultTimezone: "America/Caracas",
  },
  {
    code: "US",
    name: "Estados Unidos",
    flag: "🇺🇸",
    dialCode: "1",
    currency: "USD",
    currencySymbol: "US$",
    defaultTimezone: "America/New_York",
    timezones: [
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Los_Angeles",
      "America/Phoenix",
    ],
  },
  {
    code: "ES",
    name: "España",
    flag: "🇪🇸",
    dialCode: "34",
    currency: "EUR",
    currencySymbol: "€",
    defaultTimezone: "Europe/Madrid",
    timezones: ["Europe/Madrid", "Atlantic/Canary"],
  },
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // DO

export const SUPPORTED_CURRENCIES = Array.from(
  new Set(COUNTRIES.map((c) => c.currency))
);

export function getCountryByCode(code: string | null | undefined): CountryOption {
  if (!code) return DEFAULT_COUNTRY;
  return (
    COUNTRIES.find((c) => c.code === code.toUpperCase()) ?? DEFAULT_COUNTRY
  );
}

export function getCountryTimezones(country: CountryOption): string[] {
  return country.timezones && country.timezones.length > 0
    ? country.timezones
    : [country.defaultTimezone];
}

export function getCurrencySymbol(currency: string): string {
  const found = COUNTRIES.find((c) => c.currency === currency);
  return found ? found.currencySymbol : currency;
}

/**
 * Deduces the business's country from explicit country, timezone, currency, or whatsapp_phone.
 */
export function inferCountryFromBusiness({
  country,
  timezone,
  currency,
  whatsapp_phone,
}: {
  country?: string | null;
  timezone?: string | null;
  currency?: string | null;
  whatsapp_phone?: string | null;
}): CountryOption {
  if (country) {
    const byCode = COUNTRIES.find((c) => c.code === country.toUpperCase());
    if (byCode) return byCode;
  }

  if (timezone) {
    const byTz = COUNTRIES.find(
      (c) =>
        c.defaultTimezone === timezone ||
        (c.timezones && c.timezones.includes(timezone))
    );
    if (byTz) return byTz;
  }

  if (whatsapp_phone) {
    const digits = whatsapp_phone.replace(/\D/g, "");
    // Dominican Republic local/NANP numbers: 1809/1829/1849 or 10-digit 809/829/849
    if (
      /^(1?(809|829|849))/.test(digits) &&
      (digits.length === 10 || digits.length === 11)
    ) {
      return DEFAULT_COUNTRY;
    }

    // Match longest dial code first (excluding shared "1" which is handled last)
    const nonNanp = [...COUNTRIES]
      .filter((c) => c.dialCode !== "1")
      .sort((a, b) => b.dialCode.length - a.dialCode.length);

    for (const c of nonNanp) {
      if (digits.startsWith(c.dialCode) && digits.length >= c.dialCode.length + 7) {
        return c;
      }
    }

    if (digits.startsWith("1") && digits.length === 11) {
      return getCountryByCode("US");
    }
  }

  if (currency && currency !== "USD") {
    const byCurrency = COUNTRIES.find((c) => c.currency === currency);
    if (byCurrency) return byCurrency;
  }

  return DEFAULT_COUNTRY;
}

/**
 * Splits a stored international phone string into a matching country + local number
 * for clean editing in prefix + input fields.
 */
export function splitPhoneNumber(
  rawPhone: string,
  fallbackCountry: CountryOption = DEFAULT_COUNTRY
): { country: CountryOption; localNumber: string } {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) {
    return { country: fallbackCountry, localNumber: "" };
  }

  const inferred = inferCountryFromBusiness({ whatsapp_phone: digits });
  if (
    digits.startsWith(inferred.dialCode) &&
    digits.length > inferred.dialCode.length + 6
  ) {
    return {
      country: inferred,
      localNumber: digits.slice(inferred.dialCode.length),
    };
  }

  return {
    country: fallbackCountry,
    localNumber: digits,
  };
}

/**
 * Combines a dialCode and user-typed phone into a clean digits-only international number.
 */
export function combinePhoneWithDialCode(
  dialCode: string,
  phone: string
): string {
  const cleanDial = dialCode.replace(/\D/g, "");
  const cleanPhone = phone.replace(/\D/g, "");
  if (!cleanPhone) return "";

  if (
    cleanDial &&
    cleanPhone.startsWith(cleanDial) &&
    cleanPhone.length >= cleanDial.length + 8
  ) {
    return cleanPhone;
  }

  return `${cleanDial}${cleanPhone}`;
}

/**
 * Shared normalizer for all https://wa.me/{phone} links across the app.
 * Strips all non-digits and prepends defaultDialCode when the number lacks a country prefix.
 */
export function cleanPhoneForWhatsApp(
  phone: string,
  defaultDialCode: string = "1"
): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";

  const cleanDefault = defaultDialCode.replace(/\D/g, "") || "1";

  // Dominican 10-digit local numbers always need leading "1"
  if (digits.length === 10 && /^(809|829|849)/.test(digits)) {
    return `1${digits}`;
  }

  // If it already starts with a known non-NANP country code and has sufficient length, keep it
  const knownCodes = [...COUNTRIES]
    .filter((c) => c.dialCode !== "1")
    .sort((a, b) => b.dialCode.length - a.dialCode.length);

  for (const c of knownCodes) {
    if (digits.startsWith(c.dialCode) && digits.length >= c.dialCode.length + 8) {
      return digits;
    }
  }

  // NANP 11-digit number already prefixed with 1
  if (digits.startsWith("1") && digits.length === 11) {
    return digits;
  }

  // Otherwise prepend defaultDialCode if not already prefixed
  if (
    digits.startsWith(cleanDefault) &&
    digits.length >= cleanDefault.length + 8
  ) {
    return digits;
  }

  return `${cleanDefault}${digits}`;
}
