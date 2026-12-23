import React from "react";
import styles from "./styles.module.scss";

interface Props {
  className?: string;
  label?: string;
  checked?: boolean;
  onChange?: (value: boolean) => void;
}

const Checkbox: React.FC<Props> = (props) => {
  return (
    <div className={`${styles.wrap} ${props.className || ""}`}>
      <input
        id={props.label}
        className={styles.checkbox}
        type="checkbox"
        checked={!!props.checked}
        onChange={(e) => props.onChange?.(e.target.checked)}
      />
      <label htmlFor={props.label} className={styles.label}>
        {props.label}
      </label>
    </div>
  );
};

export default Checkbox;
