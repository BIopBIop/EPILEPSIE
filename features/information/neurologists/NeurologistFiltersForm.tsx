import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { departmentsOf } from "@/features/information/neurologists/regions";
import { NEUROLOGISTS_PATH, regionHref, RESULTS_ID } from "@/features/information/neurologists/search";
import type { NeurologistFilters } from "@/features/information/neurologists/types";
import { getI18n } from "@/lib/i18n/server";

// Filtres de la liste : formulaire GET classique. Les filtres sont dans l'URL (page
// partageable, bouton Retour), sans JavaScript ; la région choisie est transmise en champ caché.
type Props = {
  filters: NeurologistFilters & { region: NonNullable<NeurologistFilters["region"]> };
};

export default async function NeurologistFiltersForm({ filters }: Props) {
  const { t, format } = await getI18n();
  const n = t.information.neurologists;
  const departments = departmentsOf(filters.region);

  return (
    <Card
      as="form"
      method="get"
      action={`${NEUROLOGISTS_PATH}#${RESULTS_ID}`}
      padding="sm"
      className="grid gap-4 sm:grid-cols-3 sm:items-end"
    >
      <input type="hidden" name="region" value={filters.region} />
      {departments.length > 1 && (
        <Field label={n.department}>
          <Select name="departement" defaultValue={filters.department ?? ""}>
            <option value="">{n.allDepartments}</option>
            {departments.map((department) => (
              <option key={department.code} value={department.code}>
                {format(n.departmentOption, { name: department.name, code: department.code })}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label={n.city}>
        <Input type="search" name="ville" defaultValue={filters.city} maxLength={80} autoComplete="address-level2" />
      </Field>
      <Field label={n.sort}>
        <Select name="tri" defaultValue={filters.sort === "city" ? "ville" : "nom"}>
          <option value="nom">{n.sortName}</option>
          <option value="ville">{n.sortCity}</option>
        </Select>
      </Field>
      <div className="flex flex-wrap gap-2 sm:col-span-3">
        <Button type="submit">{n.apply}</Button>
        <ButtonLink href={regionHref(filters.region)} variant="secondary">
          {n.reset}
        </ButtonLink>
      </div>
    </Card>
  );
}
