import { notFound } from "next/navigation";

/** Toute adresse inconnue du site affiche la page « introuvable » traduite. */
export default function UnknownPage() {
  notFound();
}
