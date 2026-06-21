// @ts-ignore
import googleIcon from '../../../images/Google.svg'
// @ts-ignore
import vkIcon from '../../../images/VK.svg';
// @ts-ignore
import telegramIcon from '../../../images/Telegram.svg';
//@ts-ignore
import "./Socialcons.css"

interface SocialLink {
  name: string;
  url: string;
  icon: string;
  className: string;
}

const socialLinks: SocialLink[] = [
  {
    name: 'Google',
    url: 'https://www.google.com',
    icon: googleIcon,
    className: 'google',
  },
  {
    name: 'VK',
    url: 'https://vk.com',
    icon: vkIcon,
    className: 'vk',
  },
  {
    name: 'Telegram',
    url: 'https://telegram.org',
    icon: telegramIcon,
    className: 'telegram',
  },
];

export const SocialLoginButtons = () => {
  return (
    <div className="social-buttons-container">
      <div className="social-icons-container">
        {socialLinks.map((social) => (
          <a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" className={`social-icon-link ${social.className}`} title={`Войти через ${social.name}`}>
            <img src={social.icon} alt={social.name} className="social-icon-image"/>
          </a>
        ))}
      </div>
    </div>
  );
};