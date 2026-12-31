import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Music2, ShoppingBag } from "lucide-react";
import type { LoginForm } from "../common/type/app.type";
import { Brand, ThemeSwitch } from "./layout/Brand";

import "./login.css";

type LoginScreenProps = {
  isLoggingIn: boolean;
  darkMode: boolean;
  setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  loginForm: LoginForm;
  setLoginForm: React.Dispatch<React.SetStateAction<LoginForm>>;
  onLogin: () => void;
  loginError: string;
};

export default function LoginScreen({
  isLoggingIn, darkMode, setDarkMode, loginForm, setLoginForm, onLogin, loginError,
}: LoginScreenProps) {
  const [visible, setVisible] = useState(false);
  return (
    <main className="login" data-dark={darkMode}>
      <section className="login-story">
        <span className="story-tag"><ShoppingBag size={17}/> Shopee Live</span>
        <h2>Hệ thống quản lý <br/>Live AI</h2>
        <p>Quản lý giỏ hàng, trả lời bình luận và theo dõi hiệu suất trên một phiên mẫu.</p>
        <div className="story-stats"><span><b>24.810</b>Lượt xem</span><span><b>186</b>Đơn hàng</span><span><b>25</b>API mô phỏng</span></div>
        <a href="./review.html">Vào Shopee Live <ArrowRight size={18}/></a>
        <small>Không cần đăng nhập · Chỉ sử dụng dữ liệu mẫu</small>
      </section>
      <ThemeSwitch darkMode={darkMode} onToggle={() => setDarkMode(prev => !prev)} />
      <section className="login-panel">
        <h1><Brand large /></h1>
        <p>Đăng nhập để quản lý các phiên phát trực tiếp</p>
        <form onSubmit={event => { event.preventDefault(); onLogin(); }}>
          <label htmlFor="email">Email</label>
          <div className="login-input">
            <Mail size={18} />
            <input id="email" type="email" autoComplete="username" required placeholder="ten@congty.vn"
              value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} />
          </div>
          <label htmlFor="password">Mật khẩu</label>
          <div className="login-input">
            <LockKeyhole size={18} />
            <input id="password" type={visible ? "text" : "password"} autoComplete="current-password" required
              placeholder="Nhập mật khẩu" value={loginForm.password}
              onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} />
            <button type="button" title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {loginError && <div role="alert">{loginError}</div>}
          <button className="login-submit" disabled={isLoggingIn}>
            {isLoggingIn ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight size={18} />
          </button>
        </form>
        <footer>
          <span><Music2 size={17} /> TikTok LIVE</span>
          <span><ShoppingBag size={17} color="#ff7045" /> Shopee Live</span>
        </footer>
      </section>
    </main>
  );
}
