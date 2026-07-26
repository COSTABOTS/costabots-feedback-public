import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Send, Star } from 'lucide-react';
import {
  FALLBACK_BRANDING,
  getFeedbackClientContextFromUrl,
  getFeedbackReservationIdFromUrl,
  loadPublicFeedbackBranding,
  submitFeedback,
} from './feedback';
import type { FeedbackBranding, FeedbackSubmitState } from './feedback';

type SupportedLang = 'es' | 'en';

const GOOGLE_REVIEW_URL =
  'https://www.google.com/maps/place/Safari+Restaurant/@36.5136772,-4.6574474,15z/data=!4m12!1m2!2m1!1sSafari+Restaurant+Wyndham+Fuengirola!3m8!1s0xd731df9652a6df5:0x6f0fd4bdf886a80b!8m2!3d36.5136772!4d-4.638393!9m1!1b1!15sCiRTYWZhcmkgUmVzdGF1cmFudCBXeW5kaGFtIEZ1ZW5naXJvbGEiA4gBAVomIiRzYWZhcmkgcmVzdGF1cmFudCB3eW5kaGFtIGZ1ZW5naXJvbGGSAQpyZXN0YXVyYW50mgFEQ2k5RFFVbFJRVU52WkVOb2RIbGpSamx2VDJ4T1NHTlVSblZqYkRoM1RqQndjMXB0VGs5UFJHUXlVVE5HV1ZVeVl4QULgAQD6AQQIABA1!16s%2Fg%2F11gphzrlpz?entry=ttu&g_ep=EgoyMDI2MDUyMC4wIKXMDSoASAFQAw%3D%3D';

const TRIPADVISOR_REVIEW_URL =
  'https://www.tripadvisor.com/UserReviewEdit-g315915-d8680692-Safari_Restaurant-Fuengirola_Costa_del_Sol_Province_of_Malaga_Andalucia.html';

const translations = {
  es: {
    mainTitle: '¿Cómo valorarías tu experiencia?',
    subtitle: 'Tu opinión nos ayuda a mejorar cada día.',
    name: 'Nombre',
    starText: 'Toca para valorar tu visita',
    comment: 'Déjanos un comentario',
    commentPlaceholder: 'Cuéntanos tu experiencia...',
    submit: 'Enviar valoración',
    sending: 'Enviando...',
    success: '¡Gracias por tu valoración!',
    successSubtitle: '¿Nos ayudas compartiendo tu experiencia?',
    lowSuccessTitle: 'Tu opinión es muy importante para nosotros',
    lowSuccessMessage: 'Hemos recibido tu comentario correctamente y nuestro equipo lo revisará personalmente.',
    lowSuccessExtra: [
      'Escuchar a nuestros clientes nos ayuda a seguir mejorando cada día.',
      'Gracias por dedicar unos minutos a compartir tu experiencia.',
    ],
    googleReview: 'Dejar reseña en Google',
    tripadvisorReview: 'Dejar reseña en TripAdvisor',
    error: 'No se ha podido enviar la valoración en este momento.',
    alreadySubmittedTitle: 'Valoración ya enviada',
    alreadySubmittedMessage: 'Ya hemos recibido tu valoración. Muchas gracias por compartir tu experiencia.',
  },
  en: {
    mainTitle: 'How was your experience?',
    subtitle: 'Your opinion helps us improve every day.',
    name: 'Name',
    starText: 'Tap to rate your visit',
    comment: 'Leave us a comment',
    commentPlaceholder: 'Tell us about your experience...',
    submit: 'Submit feedback',
    sending: 'Sending...',
    success: 'Thank you for your feedback!',
    successSubtitle: 'Your opinion is very important to us.',
    lowSuccessTitle: 'Thank you for your feedback!',
    lowSuccessMessage: "We're sorry your experience wasn't perfect. Our team will review your feedback personally.",
    lowSuccessExtra: [],
    googleReview: 'Leave a review on Google',
    tripadvisorReview: 'Leave a review on TripAdvisor',
    error: 'Something went wrong. Please try again.',
    alreadySubmittedTitle: 'Feedback already submitted',
    alreadySubmittedMessage: 'We have already received your feedback. Thank you for sharing your experience.',
  },
} satisfies Record<SupportedLang, Record<string, string | string[]>>;

function getLangFromUrl(): SupportedLang {
  return new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'es';
}

function getRatingText(rating: number) {
  return '⭐'.repeat(Math.min(5, Math.max(1, rating)));
}

export function App() {
  const idReserva = getFeedbackReservationIdFromUrl();
  const feedbackClientContext = useMemo(() => getFeedbackClientContextFromUrl(), []);
  const lang = getLangFromUrl();
  const t = translations[lang];
  const [branding, setBranding] = useState<FeedbackBranding>(FALLBACK_BRANDING);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<FeedbackSubmitState>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    loadPublicFeedbackBranding(idReserva, feedbackClientContext)
      .then((nextBranding) => {
        if (!isMounted) return;
        setBranding(nextBranding);
        if (nextBranding.alreadySubmitted) {
          setStatus('already_submitted');
        }
      })
      .catch(() => {
        if (isMounted) setBranding(FALLBACK_BRANDING);
      });

    return () => {
      isMounted = false;
    };
  }, [feedbackClientContext, idReserva]);

  const activeRating = hoverRating || rating;
  const isPositiveRating = rating >= 4;
  const googleReviewUrl = branding.googleReviewUrl || GOOGLE_REVIEW_URL;
  const tripadvisorReviewUrl = branding.tripadvisorReviewUrl || TRIPADVISOR_REVIEW_URL;
  const pageStyle = useMemo(
    () =>
      ({
        '--feedback-accent': branding.primaryColor,
        '--feedback-bg-image': branding.backgroundImageUrl ? `url("${branding.backgroundImageUrl}")` : 'none',
      }) as CSSProperties,
    [branding.backgroundImageUrl, branding.primaryColor],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!rating || status === 'sending') return;

    setStatus('sending');
    setErrorMessage('');

    try {
      const result = await submitFeedback(
        {
          id_reserva: idReserva,
          puntuacion: rating,
          puntuacion_texto: getRatingText(rating),
          comentario: comment.trim(),
          lang,
          timestamp: new Date().toISOString(),
        },
        feedbackClientContext,
      );

      if (result.alreadySubmitted) {
        setStatus('already_submitted');
        return;
      }

      setStatus('success');
    } catch (error) {
      console.error('[COSTABOTS Feedback] Error enviando valoración', error);
      setStatus('error');
      setErrorMessage(t.error as string);
    }
  }

  return (
    <main className="feedback-shell" style={pageStyle}>
      <section className="feedback-card" aria-label={`Valoración de ${branding.restaurantName}`}>
        {status === 'success' || status === 'already_submitted' ? (
          <div className="success-view">
            <span className="success-icon" aria-hidden="true">
              <CheckCircle2 size={42} />
            </span>
            <p className="restaurant-name">{branding.restaurantName}</p>
            {status === 'already_submitted' ? (
              <>
                <h1>{t.alreadySubmittedTitle as string}</h1>
                <p>{t.alreadySubmittedMessage as string}</p>
              </>
            ) : isPositiveRating ? (
              <>
                <h1>{t.success as string}</h1>
                <p>{t.successSubtitle as string}</p>
                <div className="review-actions">
                  {googleReviewUrl && (
                    <a className="review-button" href={googleReviewUrl} rel="noreferrer" target="_blank">
                      {t.googleReview as string}
                      <ExternalLink size={17} />
                    </a>
                  )}
                  {tripadvisorReviewUrl && (
                    <a className="review-button secondary" href={tripadvisorReviewUrl} rel="noreferrer" target="_blank">
                      {t.tripadvisorReview as string}
                      <ExternalLink size={17} />
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <h1>{t.lowSuccessTitle as string}</h1>
                <div className="private-thanks-copy">
                  <p>{t.lowSuccessMessage as string}</p>
                  {(t.lowSuccessExtra as string[]).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                <p className="thanks-signature">{lang === 'en' ? `${branding.restaurantName} Team` : `Equipo ${branding.restaurantName}`}</p>
              </>
            )}
          </div>
        ) : (
          <form className="feedback-form" onSubmit={handleSubmit}>
            <div className="brand-avatar">
              {branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.restaurantName} />
              ) : (
                <span aria-hidden="true">{branding.restaurantName.slice(0, 1).toUpperCase()}</span>
              )}
            </div>

            <p className="restaurant-name">{branding.restaurantName}</p>

            <div className="bot-message">
              <h1>{t.mainTitle as string}</h1>
              <p>{t.subtitle as string}</p>
            </div>

            <fieldset className="rating-field" aria-label={t.starText as string}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  aria-label={`${value} ${value === 1 ? 'estrella' : 'estrellas'}`}
                  aria-pressed={rating === value}
                  className={value <= activeRating ? 'is-active' : ''}
                  onBlur={() => setHoverRating(0)}
                  onClick={() => setRating(value)}
                  onFocus={() => setHoverRating(value)}
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(0)}
                  type="button"
                >
                  <Star size={39} fill="currentColor" />
                </button>
              ))}
            </fieldset>

            <label className="comment-field">
              {t.comment as string}
              <textarea
                onChange={(event) => setComment(event.target.value)}
                placeholder={t.commentPlaceholder as string}
                rows={4}
                value={comment}
              />
            </label>

            {status === 'error' && (
              <p className="error-message">
                <AlertCircle size={17} />
                {errorMessage}
              </p>
            )}

            <button className="submit-button" disabled={!rating || status === 'sending'} type="submit">
              <Send size={18} />
              {status === 'sending' ? (t.sending as string) : (t.submit as string)}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
