import Image from 'next/image';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Image src="/brand/touchline-lockup-full-color.svg" alt="TOUCHLINE" width={144} height={23} />
        <span>Competition coverage for departmental football.</span>
      </div>
    </footer>
  );
}
