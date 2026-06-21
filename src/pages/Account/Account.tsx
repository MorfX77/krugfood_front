import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Edit2, Bell } from 'lucide-react';
import { Header } from '../../components/Index/Header/Header';
import { Footer } from '../../components/Index/Footer/Footer';
import { CartModal } from '../../components/Index/Cart/CartModal';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Package } from 'lucide-react';
import $api from '../../api/clientAxios';
import type { UserProfile, FavoriteDish, BonusTransaction, Order, Product } from '../../types/models';

const Account = () => {
    const navigate = useNavigate();
    const { addToCart, openCart } = useCart();
    const { logout } = useAuth();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [favoriteDish, setFavoriteDish] = useState<FavoriteDish | null>(null);
    const [favoriteOrder, setFavoriteOrder] = useState<Order | null>(null);
    const [bonusHistory, setBonusHistory] = useState<BonusTransaction[]>([]);
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
    const showToast = (message: string) => {
        setToast({ message, visible: true });
        setTimeout(() => {
            setToast(prev => ({ ...prev, visible: false }));
        }, 3000);
    };
    const [formData, setFormData] = useState({
        firstname: '',
        lastname: '',
        patronimyc: '',
        email: '',
        number: '',
        card: '',
        address: '',
        password: ''
    });
    useEffect(() => {
        loadUserData();
    }, []);
    const loadUserData = async () => {
        try {
            setLoading(true);
            const userResponse = await $api.get('/profile');
            setUser(userResponse.data.user);
            setFormData({
                firstname: userResponse.data.user.firstname,
                lastname: userResponse.data.user.lastname,
                patronimyc: userResponse.data.user.patronymic || '',
                email: userResponse.data.user.email || '',
                number: userResponse.data.user.number,
                card: userResponse.data.user.card || '',
                address: userResponse.data.user.address || '',
                password: '',
            });
            try {
                const dishResponse = await $api.get('/profile/favorite-dish');
                setFavoriteDish(dishResponse.data.favorite_dish);
            } catch (e) {
                console.log('Нет любимого блюда');
            }
            try {
                const orderResponse = await $api.get('/profile/favorite-order');
                setFavoriteOrder(orderResponse.data.favorite_order);
            } catch (e) {
                console.log('Нет любимого заказа');
            }
            try {
                const bonusResponse = await $api.get('/profile/bonus-history');
                setBonusHistory(bonusResponse.data.bonus_history || []);
            } catch (e) {
                console.log('Ошибка загрузки истории бонусов');
                setBonusHistory([]);
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            showToast('Ошибка загрузки профиля');
        } finally {
            setLoading(false);
        }
    };
    const handleLogoutRequest = () => {
        setShowLogoutModal(true);
    };
    const handleLogoutConfirm = async () => {
        setShowLogoutModal(false);
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error('Ошибка при выходе:', error);
            showToast('Ошибка при выходе из аккаунта');
        }
    };
    const handleLogoutCancel = () => {
        setShowLogoutModal(false);
    };
    const handleEditProfile = async () => {
        if (!isEditing) {
            setIsEditing(true);
            return;
        }
        try {
            await $api.put('/profile', {
                firstname: formData.firstname,
                lastname: formData.lastname,
                patronymic: formData.patronimyc,
                email: formData.email,
                number: formData.number,
                card: formData.card,
                address: formData.address,
                password: formData.password || undefined
            });
            await loadUserData();
            setIsEditing(false);
            showToast('Профиль успешно обновлён');
        } catch (error: any) {
            console.error('Ошибка обновления профиля:', error);
            const errorMessage = error.response?.data?.message || 'Ошибка при обновлении профиля';
            showToast(errorMessage);
        }
    };
    const handleSubscribe = async () => {
        try {
            await $api.post('/profile/subscribe', {
                is_subscribed: !isSubscribed
            });
            setIsSubscribed(!isSubscribed);
            showToast(isSubscribed ? 'Вы отписались от рассылки' : 'Вы подписались на рассылку');
        } catch (error) {
            console.error('Ошибка подписки:', error);
            showToast('Ошибка подписки');
        }
    };
    const handleReorderDish = async (productId: number) => {
        try {
            const productResponse = await $api.get(`/products/${productId}`);
            const productData = productResponse.data;
            const categoryName = productData.categoryName ||
                (productData.name.includes('Пицца') ? 'Пиццы' : 'Другое');
            const selectedSize = favoriteDish?.favorite_size || 2;
            let finalPrice = Number(productData.price) || 0;
            if (categoryName === 'Пиццы') {
                try {
                    const priceResponse = await $api.get(`/pizza-prices/product/${productId}`);
                    const prices = priceResponse.data.prices || [];
                    const priceForSize = prices.find((p: any) => p.fk_pizza_size === selectedSize);
                    if (priceForSize) {
                        finalPrice = Number(priceForSize.price_by_size);
                    }
                } catch (error) {
                    console.error('Ошибка загрузки цен:', error);
                }
            }
            const productToAdd: Product = {
                id: productData.pk_product || productData.id,
                pk_product: productData.pk_product,
                name: productData.name,
                price: finalPrice,
                description: productData.description || '',
                on_sale: productData.on_sale || false,
                image: productData.image,
                categoryName: categoryName,
                fk_category: productData.fk_category ?? null,
                fk_pizza_size: categoryName === 'Пиццы' ? selectedSize : null,
                weight: productData.weight || null
            };
            await addToCart(productToAdd, true);
            showToast(`Товар "${productToAdd.name}" добавлен в корзину`);
        } catch (error) {
            console.error('Ошибка заказа:', error);
            showToast('Ошибка при добавлении в корзину');
        }
    };
    const handleRepeatOrder = async (orderId: number) => {
        try {
            const orderResponse = await $api.get(`/orders/${orderId}`);
            const orderData = orderResponse.data.order;
            if (!orderData.carts || orderData.carts.length === 0) {
                showToast('В заказе нет товаров');
                return;
            }
            let addedCount = 0;
            for (const item of orderData.carts) {
                const productResponse = await $api.get(`/products/${item.fk_product}`);
                const productData = productResponse.data;
                const categoryName = productData.categoryName ||
                    (productData.name.includes('Пицца') ? 'Пиццы' : 'Другое');
                const itemSize = item.fk_pizza_size || null;
                let finalPrice = Number(item.item_price) || Number(productData.price) || 0;
                if (categoryName === 'Пиццы' && itemSize) {
                    try {
                        const priceResponse = await $api.get(`/pizza-prices/product/${item.fk_product}`);
                        const prices = priceResponse.data.prices || [];
                        const priceForSize = prices.find((p: any) => p.fk_pizza_size === itemSize);
                        if (priceForSize) {
                            finalPrice = Number(priceForSize.price_by_size);
                        }
                    } catch (error) {
                        console.error('Ошибка загрузки цен для пиццы:', error);
                    }
                }
                const productToAdd: Product = {
                    id: productData.pk_product || productData.id,
                    pk_product: productData.pk_product,
                    name: productData.name,
                    price: finalPrice,
                    description: productData.description || '',
                    on_sale: productData.on_sale || false,
                    image: productData.image,
                    categoryName: categoryName,
                    fk_category: productData.fk_category ?? null,
                    fk_pizza_size: itemSize,
                    weight: productData.weight || null
                };
                for (let i = 0; i < item.count; i++) {
                    await addToCart(productToAdd, false);
                    addedCount++;
                    await new Promise(resolve => setTimeout(resolve, 50));
                }
            }
            showToast(`Заказ повторен! ${addedCount} товаров добавлено в корзину`);
            openCart();
        } catch (error) {
            console.error('Ошибка повтора заказа:', error);
            showToast('Ошибка при повторе заказа');
        }
    };
    const handleCancelEdit = () => {
        setIsEditing(false);
        if (user) {
            setFormData({
                firstname: user.firstname,
                lastname: user.lastname,
                patronimyc: user.patronymic || '',
                email: user.email || '',
                number: user.number,
                card: user.card || '',
                address: user.address || '',
                password: ''
            });
        }
    };
    if (loading) {
        return (
            <div className="profile-container">
                <Header/>
                <div className="loading">
                    <div className="spinner"></div>
                    <p>Загрузка профиля...</p>
                </div>
                <Footer/>
                <CartModal/>
            </div>
        );
    }
    if (!user) {
        return (
            <div className="profile-container">
                <Header/>
                <div className="error">
                    <h2>Ошибка загрузки профиля</h2>
                    <p>Пожалуйста, <button onClick={() => navigate('/login')}>войдите снова</button></p>
                </div>
                <Footer/>
                <CartModal/>
            </div>
        );
    }
    return (
        <div className="profile-container">
            <Header />
            {toast.visible && (
                <div className="toast-notification">
                    {toast.message}
                </div>
            )}
            {showLogoutModal && (
                <div className="modal-overlay" onClick={handleLogoutCancel}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h3>Подтверждение выхода</h3>
                        <p>Вы уверены, что хотите выйти из аккаунта?</p>
                        <div className="modal-actions">
                            <button className="auth-btn modal-cancel-btn" onClick={handleLogoutCancel}>Отмена</button>
                            <button className="gradient-btn modal-confirm-btn" onClick={handleLogoutConfirm}>Выйти</button>
                        </div>
                    </div>
                </div>
            )}
            <main className="profile-main">
                <div className="profile-wrapper">
                    <div className="profile-left">
                        <div className="profile-avatar-section">
                            <div className="avatar">
                                <div className="avatar-placeholder">
                                    {user.firstname?.charAt(0) || '?'}
                                    {user.lastname?.charAt(0) || '?'}
                                </div>
                            </div>
                            <h2 className="profile-name">{user.firstname} {user.lastname}</h2>
                            {user.email && <p className="profile-email">{user.email}</p>}
                        </div>
                        <button className={`profile-edit-btn ${isEditing ? 'editing' : ''}`} onClick={handleEditProfile}>
                            <Edit2 size={18}/>
                            {isEditing ? 'Сохранить' : 'Редактировать профиль'}
                        </button>
                        {isEditing && (
                            <div className="profile-edit-form">
                                <div className="form-group">
                                    <label>Имя</label>
                                    <input type="text" value={formData.firstname} onChange={(e) => setFormData({ ...formData, firstname: e.target.value })} placeholder="Введите имя"/>
                                </div>
                                <div className="form-group">
                                    <label>Фамилия</label>
                                    <input type="text" value={formData.lastname} onChange={(e) => setFormData({ ...formData, lastname: e.target.value })} placeholder="Введите фамилию"/>
                                </div>
                                <div className="form-group">
                                    <label>Отчество</label>
                                    <input type="text" value={formData.patronimyc} onChange={(e) => setFormData({ ...formData, patronimyc: e.target.value })} placeholder="Введите отчество"/>
                                </div>
                                <div className="form-group">
                                    <label>Email</label>
                                    <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="Введите email"/>
                                </div>
                                <div className="form-group">
                                    <label>Номер телефона</label>
                                    <input type="tel" value={formData.number} onChange={(e) => setFormData({ ...formData, number: e.target.value })} placeholder="Введите номер телефона"/>
                                </div>
                                <div className="form-group">
                                    <label>Номер карты</label>
                                    <input type="text" value={formData.card} onChange={(e) => setFormData({ ...formData, card: e.target.value })} placeholder="Введите номер карты"/>
                                </div>
                                <div className="form-group">
                                    <label>Адрес доставки</label>
                                    <input type="text" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder="Введите адрес доставки"/>
                                </div>
                                <div className="form-group">
                                    <label>Новый пароль</label>
                                    <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="Оставьте пустым, если не хотите менять"/>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                    <button className="gradient-btn" onClick={handleEditProfile} style={{ flex: 1 }}>Сохранить</button>
                                    <button className="auth-btn" onClick={handleCancelEdit} style={{flex: 1, border: '1px solid #d1d5db', background: 'none'}}>Отмена</button>
                                </div>
                            </div>
                        )}
                        {!isEditing && (
                            <>
                                <div className="profile-info">
                                    <div className="info-item">
                                        <span className="info-label">Телефон:</span>
                                        <span className="info-value">{user.number}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Email:</span>
                                        <span className="info-value">{user.email || 'Не указан'}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Баллы:</span>
                                        <span className="info-value bonus-value">{user.user_bonus}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Адрес:</span>
                                        <span className="info-value">{user.address || 'Не указан'}</span>
                                    </div>
                                </div>
                                <button className={`subscription-btn ${isSubscribed ? 'subscribed' : ''}`} onClick={handleSubscribe}>
                                    <Bell size={18} />
                                    {isSubscribed ? 'Вы подписаны на рассылку' : 'Подписаться на рассылку'}
                                </button>
                            </>
                        )}
                        <Link to="/orders" className="subscription-btn">
                            <Package size={18} />
                            История заказов
                        </Link>
                        <button className="logout-btn" onClick={handleLogoutRequest}>
                            <LogOut size={18} />
                            Выход из аккаунта
                        </button>
                    </div>
                    <div className="profile-right">
                        <div className="favorite-section">
                            <h3 className="account-section-title">Самое любимое</h3>
                            {favoriteDish ? (
                                <div className="favorite-item">
                                    <div className="favorite-image">
                                        <img src={favoriteDish.image || 'https://via.placeholder.com/150'} alt={favoriteDish.product_name} onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150';}}/>
                                    </div>
                                    <div className="favorite-info">
                                        <h4>{favoriteDish.product_name}</h4>
                                        <p>Заказано {favoriteDish.times_ordered} раз</p>
                                        <button className="reorder-btn" onClick={() => handleReorderDish(favoriteDish.product_id)}>Заказать ещё</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <p>У вас пока нет избранного блюда</p>
                                    <p className="empty-state-hint">Сделайте заказ, чтобы оно появилось!</p>
                                </div>
                            )}
                        </div>
                        <div className="favorite-section">
                            <h3 className="account-section-title">Любимый заказ</h3>
                            {favoriteOrder ? (
                                <div className="favorite-order">
                                    <div className="order-header">
                                        <span className="order-id">Заказ #{favoriteOrder.pk_order}</span>
                                        <span className="order-total">{favoriteOrder.total_price}₽</span>
                                    </div>
                                    {favoriteOrder.created_at && (
                                        <div className="order-date">
                                            {new Date(favoriteOrder.created_at).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'})}
                                        </div>
                                    )}
                                    <div className="order-items">
                                        {favoriteOrder.items && favoriteOrder.items.map((item, index) => (
                                            <div key={index} className="order-item">
                                                <span className="item-name">{item.product_name}</span>
                                                <span className="item-qty">×{item.count}</span>
                                                <span className="item-price">{item.price}₽</span>
                                            </div>
                                        ))}
                                    </div>
                                    <button className="repeat-btn" onClick={() => handleRepeatOrder(favoriteOrder.pk_order)}>Повторить заказ</button>
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <p>У вас пока нет избранного заказа</p>
                                    <p className="empty-state-hint">Сделайте заказ, чтобы он появился!</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {bonusHistory.length > 0 && (
                    <div className="bonus-history">
                        <h3 className="account-section-title">История операций с бонусами</h3>
                        <div className="bonus-table-wrapper">
                            <table className="bonus-table">
                                <thead>
                                    <tr>
                                        <th>Дата</th>
                                        <th>Описание</th>
                                        <th className="text-right">Начислено</th>
                                        <th className="text-right">Списано</th>
                                        <th className="text-right">Баланс</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bonusHistory.map((transaction, index) => (
                                        <tr key={index}>
                                            <td>{new Date(transaction.date).toLocaleDateString('ru-RU')}</td>
                                            <td>{transaction.description}</td>
                                            <td className="text-right bonus-added">
                                                {transaction.added_bonus > 0 ? `+${transaction.added_bonus}` : '-'}
                                            </td>
                                            <td className="text-right bonus-subtracted">
                                                {transaction.subtracted_bonus > 0 ? `-${transaction.subtracted_bonus}` : '-'}
                                            </td>
                                            <td className="text-right bonus-balance">
                                                {transaction.balance}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </main>
            <Footer/>
            <CartModal/>
        </div>
    );
};
export default Account;