import { ObjectSearch } from "@/components/object-search";

export const metadata = { title: "Buscar objeto" };

export default async function ObjectsPage({ searchParams }) {
  const params = await searchParams;
  const initialSearch = typeof params.search === "string" ? params.search : "";
  return <ObjectSearch initialSearch={initialSearch} />;
}
