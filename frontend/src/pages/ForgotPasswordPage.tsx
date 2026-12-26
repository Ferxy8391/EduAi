import { Link } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";

export function ForgotPasswordPage() {
  return (
    <AuthLayout
      kicker="Şifre desteği"
      title="Şifrenizi mi unuttunuz?"
      description="Güvenlik nedeniyle şifre sıfırlama yalnızca yönetici tarafından yapılır."
    >
      <div className="auth-error" role="status">
        <span aria-hidden="true">i</span>
        <p>
          Hesabınızın şifresini sıfırlatmak için kayıtlı e-posta adresinizi
          kullanarak yöneticinizle iletişime geçin. Yönetici yeni geçici şifre
          oluşturacaktır.
        </p>
      </div>

      <Link className="auth-submit" to="/login">
        Giriş ekranına dön
      </Link>
    </AuthLayout>
  );
}
