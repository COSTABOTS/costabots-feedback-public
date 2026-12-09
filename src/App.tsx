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
    successSubtitle: 'Tu opinión nos ayuda a mejorar cada día.',
    publicReviewPrompt: 'Si lo deseas, puedes compartir tu experiencia en una reseña pública.',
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
    successSubtitle: 'Your feedback helps us improve every day.',
    publicReviewPrompt: 'If you wish, you can share your experience in a public review.',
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
  const { googleReviewUrl, tripadvisorReviewUrl } = branding;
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
            <h1>{(status === 'already_submitted' ? t.alreadySubmittedTitle : t.success) as string}</h1>
            <p>{(status === 'already_submitted' ? t.alreadySubmittedMessage : t.successSubtitle) as string}</p>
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
        {(googleReviewUrl || tripadvisorReviewUrl) && (
          <div className="public-review-options" style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <p>{t.publicReviewPrompt as string}</p>
            <div className="review-actions">
              {googleReviewUrl && (
                <a className="review-button" href={googleReviewUrl} rel="noopener noreferrer" target="_blank">
                  {t.googleReview as string}
                  <ExternalLink size={17} />
                </a>
              )}
              {tripadvisorReviewUrl && (
                <a className="review-button secondary" href={tripadvisorReviewUrl} rel="noopener noreferrer" target="_blank">
                  {t.tripadvisorReview as string}
                  <ExternalLink size={17} />
                </a>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
