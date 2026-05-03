interface Props {
  onClick: () => void;
  disabled?: boolean;
}

export function ImStuckButton({ onClick, disabled }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="btn-danger disabled:opacity-60"
    >
      <span aria-hidden>🆘</span> I'm stuck
    </button>
  );
}
