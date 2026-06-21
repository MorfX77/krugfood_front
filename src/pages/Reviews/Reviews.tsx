import { useState, useEffect } from 'react';
import { Header } from '../../components/Index/Header/Header';
import { Footer } from '../../components/Index/Footer/Footer';
import { CartModal } from '../../components/Index/Cart/CartModal';
import { Loader2, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import $api from '../../api/clientAxios';
import RuCensor from 'russian-bad-word-censor';
const censor = new RuCensor('strict');

interface Review {
    id: number;
    rating: number;
    text: string;
    created_at: string;
    user_name: string;
    fk_user: number | null;
}

const Reviews = () => {
    const { user } = useAuth();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [newRating, setNewRating] = useState(5);
    const [newComment, setNewComment] = useState('');
    const [hoverRating, setHoverRating] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<{ rating?: string; comment?: string }>({});
    const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });

    const showToast = (message: string) => {
        setToast({ message, visible: true });
        setTimeout(() => {
            setToast(prev => ({ ...prev, visible: false }));
        }, 3000);
    };

    useEffect(() => {
        loadReviews();
    }, []);

    const loadReviews = async () => {
        try {
            setLoading(true);
            const response = await $api.get('/reviews');
            let reviewsData = [];
            if (Array.isArray(response.data)) {
                reviewsData = response.data;
            } else if (response.data.reviews && Array.isArray(response.data.reviews)) {
                reviewsData = response.data.reviews;
            }
            const formattedReviews = reviewsData.map((item: any) => ({
                id: item.pk_review || item.id,
                rating: item.rating || 0,
                text: item.review_text || item.text || item.comment || '',
                created_at: item.created_at || new Date().toISOString(),
                user_name: item.user_name || item.user || 'Аноним',
                fk_user: item.fk_user || null
            }));
            setReviews(formattedReviews);
        } catch (error) {
            console.error('Ошибка загрузки отзывов:', error);
            setError('Не удалось загрузить отзывы');
        } finally {
            setLoading(false);
        }
    };

    const validateForm = () => {
        const errors: { rating?: string; comment?: string } = {};
        if (!newRating || newRating < 1 || newRating > 5) {
            errors.rating = 'Укажите рейтинг от 1 до 5';
        }
        if (!newComment || newComment.trim().length < 5) {
            errors.comment = 'Комментарий должен содержать минимум 5 символов';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) return;
        
        let finalComment = newComment.trim();
        if (censor.isContainsBadWords(finalComment)) {
            finalComment = censor.replace(finalComment, '*');
            showToast('Отзыв был отредактирован из-за недопустимых слов.');
        }
        
        setSubmitting(true);
        try {
            const response = await $api.post('/reviews', {
                rating: newRating,
                comment: finalComment
            });
            const newReview = {
                id: response.data.review.id,
                rating: response.data.review.rating,
                text: response.data.review.text,
                created_at: response.data.review.created_at,
                user_name: response.data.review.user,
                fk_user: user?.id || null
            };
            setReviews(prev => [newReview, ...prev]);
            setNewRating(5);
            setNewComment('');
            setFormErrors({});
            showToast('Спасибо за отзыв!');
        } catch (error: any) {
            console.error('Ошибка при добавлении отзыва:', error);
            if (error.response?.status === 403) {
                showToast('Необходимо авторизоваться, чтобы оставить отзыв');
            } else if (error.response?.data?.errors) {
                setFormErrors(error.response.data.errors);
            } else {
                showToast('Ошибка при добавлении отзыва');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const getInitials = (userName: string) => {
        if (!userName || userName === 'Аноним') return '??';
        const names = userName.split(' ');
        if (names.length >= 2) {
            return `${names[0][0]}${names[1][0]}`.toUpperCase();
        }
        return names[0][0].toUpperCase();
    };

    const renderStars = (rating: number, interactive = false, onHover?: (r: number) => void, onClick?: (r: number) => void) => {
        return [...Array(5)].map((_, i) => {
            const starValue = i + 1;
            const isFilled = interactive
                ? (hoverRating ? starValue <= hoverRating : starValue <= rating)
                : starValue <= rating;
            return (
                <Star
                    key={i}
                    size={interactive ? 28 : 16}
                    className={interactive ? 'star-interactive' : ''}
                    fill={isFilled ? '#FF6700' : 'none'}
                    color={isFilled ? '#FF6700' : '#D1D5DB'}
                    style={interactive ? { cursor: 'pointer' } : {}}
                    onMouseEnter={() => interactive && onHover?.(starValue)}
                    onMouseLeave={() => interactive && onHover?.(0)}
                    onClick={() => interactive && onClick?.(starValue)}
                />
            );
        });
    };

    const REVIEWS_PER_PAGE = 6;
    const totalSlides = Math.ceil(reviews.length / REVIEWS_PER_PAGE);
    const startIndex = currentSlide * REVIEWS_PER_PAGE;
    const visibleReviews = reviews.slice(startIndex, startIndex + REVIEWS_PER_PAGE);

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % totalSlides);
    };

    const prevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    };

    const goToSlide = (slideIndex: number) => {
        setCurrentSlide(slideIndex);
    };

    return (
        <div className="reviews-page">
            <Header />
            <main className="reviews-main" id='reviews-start'>
                <section className="reviews-section">
                    <div className="container">
                        <div className="reviews-header">
                            <h2 className="review-section-title">Что говорят наши гости</h2>
                        </div>

                        {toast.visible && (
                            <div className="toast-notification">
                                {toast.message}
                            </div>
                        )}

                        {loading ? (
                            <div className="loading-container">
                                <Loader2 size={40} className="animate-spin" color="#FF6700" />
                                <p>Загрузка отзывов...</p>
                            </div>
                        ) : error ? (
                            <div className="error-message">{error}</div>
                        ) : reviews.length === 0 ? (
                            <div className="empty-state">
                                <p>Пока нет отзывов</p>
                                <p className="empty-state-hint">Будьте первым, кто оставит отзыв!</p>
                            </div>
                        ) : (
                            <>
                                <div className="reviews-carousel-container">
                                    {totalSlides > 1 && (
                                        <button className="carousel-nav carousel-prev" onClick={prevSlide} aria-label="Предыдущие отзывы"><ChevronLeft size={24} /></button>
                                    )}
                                    <div className="reviews-grid">
                                        {visibleReviews.map((review) => (
                                            <div key={review.id} className="review-card">
                                                <div className="review-header">
                                                    <div className="review-author">
                                                        <div className="review-avatar">
                                                            {getInitials(review.user_name)}
                                                        </div>
                                                        <span className="review-author-name">
                                                            {review.user_name}
                                                        </span>
                                                    </div>
                                                    <div className="review-date">{formatDate(review.created_at)}</div>
                                                </div>
                                                <div className="review-rating">
                                                    {renderStars(review.rating)}
                                                </div>
                                                <p className="review-text">"{review.text}"</p>
                                            </div>
                                        ))}
                                    </div>
                                    {totalSlides > 1 && (
                                        <button className="carousel-nav carousel-next" onClick={nextSlide} aria-label="Следующие отзывы"><ChevronRight size={24} /></button>
                                    )}
                                </div>
                                {totalSlides > 1 && (
                                    <div className="carousel-dots">
                                        {Array.from({ length: totalSlides }).map((_, index) => (
                                            <button
                                                key={index}
                                                className={`carousel-dot ${currentSlide === index ? 'active' : ''}`}
                                                onClick={() => goToSlide(index)}
                                                aria-label={`Перейти к странице ${index + 1}`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </>
                        )}

                        <div className="add-review-form-container">
                            <form onSubmit={handleSubmitReview} className="add-review-form">
                                <h3>Оставить отзыв</h3>
                                <div className="form-group">
                                    <label>Ваша оценка</label>
                                    <div className="rating-input">
                                        {renderStars(
                                            newRating,
                                            true,
                                            (r) => setHoverRating(r),
                                            (r) => setNewRating(r)
                                        )}
                                    </div>
                                    {formErrors.rating && (
                                        <span className="error-text">{formErrors.rating}</span>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label>Ваш отзыв</label>
                                    <textarea
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Поделитесь своими впечатлениями..."
                                        rows={4}
                                        maxLength={300}
                                        className={formErrors.comment ? 'error' : ''}
                                    />
                                    <div className="textarea-footer">
                                        {formErrors.comment && (
                                            <span className="error-text">{formErrors.comment}</span>
                                        )}
                                        <span className="char-counter">
                                            {newComment.length}/300
                                        </span>
                                    </div>
                                </div>
                                <div className="form-actions">
                                    <button type="submit" className="submit-btn gradient-btn" disabled={submitting}>
                                        {submitting ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                Отправка...
                                            </>
                                        ) : 'Отправить отзыв'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </section>
            </main>
            <Footer />
            <CartModal />
        </div>
    );
};

export default Reviews;