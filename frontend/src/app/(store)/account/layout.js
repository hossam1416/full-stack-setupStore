import AccountFrame from "./_components/AccountFrame";

// Every /account page (profile, orders, saved builds) shares the same header and page list.
export default function AccountLayout({ children }) {
  return <AccountFrame>{children}</AccountFrame>;
}
