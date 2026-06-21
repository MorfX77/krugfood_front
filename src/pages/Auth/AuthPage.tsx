import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { LoginData, RegisterData } from '../../types';
import { getRoleHomePath } from '../../utils/roleAccess';
import './AuthPage.css';

type Mode = 'login' | 'register';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, register, isAuthenticated, loading: authLoading, user } = useAuth();

  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(getRoleHomePath(user?.role), { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate, user]);

  // --- LOGIN ---
  const [loginForm, setLoginForm] = useState<LoginData>({
    login: '',
    password: '',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(loginForm);
      navigate(getRoleHomePath(loggedUser?.role), { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Ошибка входа'
      );
    } finally {
      setLoading(false);
    }
  };

  // --- REGISTER ---
  const [regForm, setRegForm] = useState<RegisterData>({
    firstname: '',
    lastname: '',
    patronymic: '',
    number: '',
    email: '',
    password: '',
  });

  const [confirmPwd, setConfirmPwd] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (regForm.password.length < 6) {
      setError('Пароль минимум 6 символов');
      return;
    }

    if (regForm.password !== confirmPwd) {
      setError('Пароли не совпадают');
      return;
    }

    setLoading(true);

    try {
      const registeredUser = await register(regForm);
      navigate(getRoleHomePath(registeredUser?.role), { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Ошибка регистрации'
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setError('');
  };

  if (authLoading) return <div className="loading-center">Загрузка...</div>;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">КФ</div>
          <h1 className="auth-title">КФ Работа</h1>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Вход для сотрудников КругФуд'
              : 'Регистрация сотрудника КругФуд'}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Регистрация
          </button>
        </div>

        {error && (
          <div className="auth-error">
            <span className="auth-error-icon">⚠</span>
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form className="auth-form" onSubmit={handleLogin}>
            <div className="auth-field">
              <label className="label">
                Email или телефон<span className="red-star">*</span>
              </label>
              <input
                className="input"
                name="login"
                type="text"
                placeholder="example@mail.ru или +7XXXXXXXXXX"
                value={loginForm.login}
                onChange={(e) =>
                  setLoginForm((p) => ({ ...p, login: e.target.value }))
                }
                required
              />
            </div>

            <div className="auth-field">
              <label className="label">
                Пароль<span className="red-star">*</span>
              </label>
              <input
                className="input"
                name="password"
                type="password"
                placeholder="Введите пароль"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm((p) => ({ ...p, password: e.target.value }))
                }
                required
              />
            </div>

            <button className="submitBtn auth-submit" type="submit" disabled={loading}>
              {loading ? 'Вход...' : 'Войти'}
            </button>

            <p className="auth-hint">
              Нет аккаунта?{' '}
              <span className="auth-link" onClick={() => switchMode('register')}>
                Зарегистрируйтесь
              </span>
            </p>
          </form>
        )}

        {mode === 'register' && (
          <form className="auth-form" onSubmit={handleRegister}>
            <div className="auth-grid">
              <div className="auth-field">
                <label className="label">
                  Фамилия<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  name="lastname"
                  placeholder="Иванов"
                  value={regForm.lastname}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, lastname: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="auth-field">
                <label className="label">
                  Имя<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  name="firstname"
                  placeholder="Иван"
                  value={regForm.firstname}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, firstname: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="auth-field auth-full">
                <label className="label">Отчество</label>
                <input
                  className="input"
                  name="patronymic"
                  placeholder="Иванович"
                  value={regForm.patronymic}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, patronymic: e.target.value }))
                  }
                />
              </div>

              <div className="auth-field">
                <label className="label">
                  Телефон<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  name="number"
                  placeholder="+7XXXXXXXXXX"
                  value={regForm.number}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, number: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="auth-field">
                <label className="label">
                  Email<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  name="email"
                  type="email"
                  placeholder="example@mail.ru"
                  value={regForm.email}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="auth-field">
                <label className="label">
                  Пароль<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  name="password"
                  type="password"
                  placeholder="Минимум 6 символов"
                  value={regForm.password}
                  onChange={(e) =>
                    setRegForm((p) => ({ ...p, password: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="auth-field">
                <label className="label">
                  Подтверждение<span className="red-star">*</span>
                </label>
                <input
                  className="input"
                  type="password"
                  placeholder="Повторите пароль"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  required
                />
              </div>
            </div>

            <button className="submitBtn auth-submit" type="submit" disabled={loading}>
              {loading ? 'Регистрация...' : 'Зарегистрироваться'}
            </button>

            <p className="auth-hint">
              Уже есть аккаунт?{' '}
              <span className="auth-link" onClick={() => switchMode('login')}>
                Войти
              </span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};