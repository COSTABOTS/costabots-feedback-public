const DETAILS_URL =
  'https://tbmkbzpdixoeucvvofjp.supabase.co/functions/v1/public-api/feedback/details';

const SUBMIT_URL =
  'https://tbmkbzpdixoeucvvofjp.supabase.co/functions/v1/public-api/feedback/submit';

const LEGACY_SAFARI_CLIENT_ID = 'CB-SAFARI-001';
const LEGACY_SAFARI_PUBLIC_TOKEN = '86511e4595e94c31a179354692be32e1';

export type FeedbackSubmitState = 'idle' | 'sending' | 'success' | 'already_submitted' | 'error';

export interface FeedbackBranding {
  restaurantName: string;
  primaryColor: string;
  logoUrl: string;
  backgroundImageUrl: string;
  googleReviewUrl: string;
  tripadvisorReviewUrl: string;
  alreadySubmitted: boolean;
}

export interface FeedbackClientContext {
  clientId: string;
  publicToken: string;
  isLegacySafariFallback: boolean;
}

export interface SubmitFeedbackPayload {
  id_reserva: string;
  puntuacion: number;
  puntuacion_texto: string;
  comentario: string;
  lang: 'es' | 'en';
  timestamp: string;
}

const CLIENT_CONFIG_KEY = 'costabots_client_config';

export const FALLBACK_BRANDING: FeedbackBranding = {
  restaurantName: 'el restaurante',
  primaryColor: '#2f7d4a',
  logoUrl: '',
  backgroundImageUrl: '',
  googleReviewUrl: '',
  tripadvisorReviewUrl: '',
  alreadySubmitted: false,
};

function toStringValue(value: unknown) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function maskPublicToken(token: string) {
  if (!token) return '';
  if (token.length <= 8) return '***';
  return `${token.slice(0, 4)}...${token.slice(-4)}`;
}

export function getFeedbackReservationIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const queryId = toStringValue(params.get('id_reserva')) || toStringValue(params.get('id'));
  if (queryId) return queryId;

  const match = window.location.pathname.match(/^\/feedback\/([^/]+)\/?$/);
  return match?.[1] ? decodeURIComponent(match[1]) : '';
}

export function getFeedbackClientContextFromUrl(): FeedbackClientContext {
  const params = new URLSearchParams(window.location.search);
  const clientId = toStringValue(params.get('client_id')) || toStringValue(params.get('clientId'));
  const publicToken = toStringValue(params.get('public_token')) || toStringValue(params.get('publicToken'));

  if (clientId && publicToken) {
    return {
      clientId,
      publicToken,
      isLegacySafariFallback: false,
    };
  }

  console.warn('[COSTABOTS Feedback] Missing client auth in URL; using legacy Safari fallback', {
    hasClientId: Boolean(clientId),
    hasPublicToken: Boolean(publicToken),
  });

  return {
    clientId: LEGACY_SAFARI_CLIENT_ID,
    publicToken: LEGACY_SAFARI_PUBLIC_TOKEN,
    isLegacySafariFallback: true,
  };
}

function pickString(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = toStringValue(source[key]);
    if (value) return value;
  }

  return '';
}

function httpsReviewUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function normalizeBranding(config: Record<string, unknown>): FeedbackBranding {
  const webhooks = typeof config.webhooks === 'object' && config.webhooks ? (config.webhooks as Record<string, unknown>) : {};
  const branding = typeof config.branding === 'object' && config.branding ? (config.branding as Record<string, unknown>) : {};
  const reviewLinks = typeof config.review_links === 'object' && config.review_links ? (config.review_links as Record<string, unknown>) : {};
  const mergedConfig = { ...webhooks, ...config };
  const mergedBranding = { ...mergedConfig, ...branding };

  return {
    restaurantName:
      pickString(mergedBranding, ['restaurante', 'rest_nombre', 'restaurantName', 'restaurant_name', 'nombre_restaurante']) ||
      FALLBACK_BRANDING.restaurantName,
    primaryColor: pickString(mergedBranding, ['color', 'primaryColor', 'primary_color']) || FALLBACK_BRANDING.primaryColor,
    logoUrl: pickString(mergedBranding, ['logo_restaurante', 'restaurantLogoUrl', 'restaurant_logo_url', 'logo', 'logoUrl']),
    backgroundImageUrl: pickString(mergedBranding, ['backgroundImageUrl', 'backgroundImage', 'restaurantBackgroundUrl', 'fondo_restaurante', 'fondo', 'background']),
    googleReviewUrl: httpsReviewUrl(reviewLinks.google),
    tripadvisorReviewUrl: httpsReviewUrl(reviewLinks.tripadvisor),
    alreadySubmitted: config.already_submitted === true,
  };
}

export function loadBrandingFromSession(): FeedbackBranding {
  try {
    const rawConfig = sessionStorage.getItem(CLIENT_CONFIG_KEY);

    if (!rawConfig) {
      return FALLBACK_BRANDING;
    }

    return normalizeBranding(JSON.parse(rawConfig) as Record<string, unknown>);
  } catch {
    return FALLBACK_BRANDING;
  }
}

async function readJsonResponse<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get('Content-Type') ?? '';
  const rawText = await response.text();

  if (!contentType.toLowerCase().includes('application/json')) {
    if (rawText.trim()) {
      console.warn('[COSTABOTS Feedback] Non-JSON response received', {
        status: response.status,
        contentType,
      });
    }
    return null;
  }

  if (!rawText.trim()) {
    return null;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    console.warn('[COSTABOTS Feedback] Invalid JSON response received', {
      status: response.status,
      contentType,
    });
    return null;
  }
}

export async function loadPublicFeedbackBranding(idReserva: string, clientContext: FeedbackClientContext): Promise<FeedbackBranding> {
  const localBranding = { ...loadBrandingFromSession(), googleReviewUrl: '', tripadvisorReviewUrl: '' };
  console.log('[COSTABOTS Feedback] details request context', {
    clientId: clientContext.clientId,
    publicToken: maskPublicToken(clientContext.publicToken),
    legacy: clientContext.isLegacySafariFallback,
  });

  const response = await fetch(DETAILS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientContext.clientId,
      public_token: clientContext.publicToken,
      id_reserva: idReserva,
    }),
  });

  if (!response.ok) {
    return localBranding;
  }

  const data = await readJsonResponse<Record<string, unknown>>(response);
  if (!data || data.encontrada === false) {
    return localBranding;
  }

  return normalizeBranding(data);
}

export async function submitFeedback(payload: SubmitFeedbackPayload, clientContext: FeedbackClientContext) {
  console.log('[COSTABOTS Feedback] submit request context', {
    clientId: clientContext.clientId,
    publicToken: maskPublicToken(clientContext.publicToken),
    legacy: clientContext.isLegacySafariFallback,
  });

  const response = await fetch(SUBMIT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientContext.clientId,
      public_token: clientContext.publicToken,
      ...payload,
    }),
  });

  const data = await readJsonResponse<Record<string, unknown>>(response);
  if (data?.already_submitted === true) {
    return { success: false, skipped: true, alreadySubmitted: true };
  }

  if (!response.ok || !data) {
    throw new Error(`Feedback request failed with status ${response.status}`);
  }

  if (data.ok !== true) {
    throw new Error(String(data.error ?? data.code ?? 'Feedback request failed'));
  }

  return {
    success: true,
    skipped: false,
    alreadySubmitted: false,
    positive: data.positive === true,
  };
}
