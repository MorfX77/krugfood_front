import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
// @ts-ignore
import companyLogo from '../../images/Маленькое лого.svg'
//@ts-ignore
import "./Auth.css"
const Login = () => {
    const { login, error, isLoading } = useAuth();
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    useEffect(() => {
        document.body.classList.add('auth-page');
        return () => {
            document.body.classList.remove('auth-page');
        };
    }, []);
    const [formData, setFormData] = useState({
        number: '',
        password: ''
    });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await login(formData);
            navigate('/');
        } catch (e) {
        }
    };
    return (
        <div className="auth-container">
            <div className='auth-container-content'>
                <a href="/"><img src={companyLogo} alt="" className='logo' /></a>
                <div className="registerr">
                    <h2>Вход в аккаунт</h2>
                    <p>Ещё нет аккаунта? <a href="register" className='register-button'>Зарегистрироваться</a></p>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className='auth-input'>
                        <label>Номер телефона</label>
                        <input name="number" value={formData.number} onChange={handleChange} placeholder="+7..." required />
                    </div>
                    <div className='auth-input2'>
                        <label>Пароль</label>
                        <div className="password-input-wrapper">
                            <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="Ваш пароль" required/>
                            <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}>
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>
                    <div className='forgot-password'>
                        <p>Забыли пароль?</p>
                    </div>
                    {error && <div style={{ color: 'red' }}>{error}</div>}
                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'Вход...' : 'Войти'}
                    </button>
                </form>
            </div>
        </div>
    );
};
export default Login;