import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import type { RegisterData } from '../../types/auth';
// @ts-ignore
import companyLogo from '../../images/Маленькое лого.svg'
//@ts-ignore
import "./Auth.css"

const Register = () => {
    const { register, error, isLoading } = useAuth();
    const navigate = useNavigate();
    const [showPasswords, setShowPasswords] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    useEffect(() => {
        document.body.classList.add('auth-page');
        return () => {
            document.body.classList.remove('auth-page');
        };
    }, []);
    const [formData, setFormData] = useState<RegisterData>({
        firstname: '',
        lastname: '',
        patronymic: '',
        number: '',
        email: '',
        password: '',
        card: '',
        address: ''
    });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== confirmPassword) {
            setPasswordError('Пароли не совпадают');
            return;
        }
        setPasswordError('');
        try {
            await register(formData);
            alert('Регистрация успешна! Теперь войдите.');
            navigate('/login');
        } catch (e) {
        }
    };
    return (
        <div className="auth-container2">
            <div className='auth-container-content2'>
                <a href="/"><img src={companyLogo} alt="" className='logo' /></a>
                <div className="loginn">
                    <h2>Регистрация</h2>
                    <p>Уже есть аккаунт? <a href="login" className='login-button'>Войти</a></p>
                </div>
                {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className='auth-input3'>
                        <label>Имя</label>
                        <input name="firstname" placeholder="Имя" onChange={handleChange} />
                    </div>
                    <div className='auth-input3'>
                        <label>Фамилия</label>
                        <input name="lastname" placeholder="Фамилия" onChange={handleChange} />
                    </div>
                    <div className='auth-input3'>
                        <label>Номер телефона</label>
                        <input name="number" placeholder="+7..." onChange={handleChange} />
                    </div>
                    <div className='auth-input3'>
                        <label>Пароль</label>
                        <div className="password-input-wrapper">
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                name="password"
                                placeholder="Ваш пароль"
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                    <div className='auth-input3'>
                        <label>Подтверждение пароля</label>
                        <div className="password-input-wrapper">
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                name="confirmPassword"
                                value={confirmPassword}
                                onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(''); }}
                                placeholder="Повторите пароль"
                            />
                            <button
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => setShowPasswords(!showPasswords)}
                                aria-label={showPasswords ? 'Скрыть пароли' : 'Показать пароли'}
                            >
                                {showPasswords ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {passwordError && <div className="password-error">{passwordError}</div>}
                    </div>
                    <div className='checkbox-submit'>
                        <input type="checkbox" /><p>Я согласен с условиями использования и политикой конфиденциальности</p>
                    </div>
                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'Регистрация...' : 'Зарегистрироваться'}
                    </button>
                </form>
            </div>
        </div>
    );
};
export default Register;