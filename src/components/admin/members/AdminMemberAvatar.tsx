type AdminMemberAvatarProps = {
  src: string;
  email: string;
  size?: number;
  className?: string;
};

export function AdminMemberAvatar({
  src,
  email,
  size = 40,
  className = "",
}: AdminMemberAvatarProps) {
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      title={email}
      decoding="async"
      className={`size-10 shrink-0 rounded-lg object-cover ring-1 ring-[var(--admin-border)] ${className}`.trim()}
    />
  );
}