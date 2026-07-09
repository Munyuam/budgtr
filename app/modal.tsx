import { Redirect } from "expo-router";

// The old modal route is no longer used; redirect to add-transaction
export default function Modal() {
  return <Redirect href="/add-transaction" />;
}
