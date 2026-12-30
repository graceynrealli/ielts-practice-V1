import type { Me } from "@ielts/shared";

export const ProfileCard = ({ user }: { user: Me }) => {
  const name = user.name || user.email;
  return (
    <section className="card me-profile" aria-label="Tài khoản">
      <span className="me-avatar" aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
      <div>
        <h1>{name}</h1>
        {user.name ? <p className="sub">{user.email}</p> : null}
      </div>
    </section>
  );
};
