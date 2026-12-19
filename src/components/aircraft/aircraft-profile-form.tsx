"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { AlertCircle, FlaskConical, Plus, Save, Trash2, X } from "lucide-react";
import { DatePicker } from "@/components/common/date-picker";
import { FieldHelpTooltip } from "@/components/common/field-help-tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  AIRCRAFT_CATEGORY_LABELS,
  AircraftProfileSchema,
  IMPERIAL_UNITS,
  METRIC_UNITS,
  STATION_CATEGORY_LABELS,
  type AircraftProfile,
} from "@/domain/aircraft";
import { DecimalInput } from "./decimal-input";

interface AircraftProfileFormProps {
  initialProfile: AircraftProfile;
  mode: "create" | "edit";
  onSubmitProfile: (profile: AircraftProfile) => void;
  onCancel: () => void;
}

function EnvelopeCardEditor({
  envelopeIndex,
  control,
  register,
  errors,
  units,
  onRemoveEnvelope,
}: {
  envelopeIndex: number;
  control: Control<AircraftProfile>;
  register: UseFormRegister<AircraftProfile>;
  errors: FieldErrors<AircraftProfile>;
  units: AircraftProfile["units"];
  onRemoveEnvelope: () => void;
}) {
  const {
    fields: vertexFields,
    append: appendVertex,
    remove: removeVertex,
  } = useFieldArray({
    control,
    name: `cgEnvelopes.${envelopeIndex}.vertices`,
  });

  const envelopeErrors = errors.cgEnvelopes?.[envelopeIndex];

  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-foreground">
          Envelope #{envelopeIndex + 1}
        </h4>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onRemoveEnvelope}
          className="min-h-11 sm:min-h-9"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          Remove Envelope
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`env-id-${envelopeIndex}`}>Envelope ID</Label>
          <Input
            id={`env-id-${envelopeIndex}`}
            {...register(`cgEnvelopes.${envelopeIndex}.id`)}
            aria-invalid={Boolean(envelopeErrors?.id)}
            placeholder="e.g. normal-category"
          />
          {envelopeErrors?.id ? (
            <p className="text-xs text-destructive">{envelopeErrors.id.message}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`env-name-${envelopeIndex}`}>Envelope Name</Label>
          <Input
            id={`env-name-${envelopeIndex}`}
            {...register(`cgEnvelopes.${envelopeIndex}.name`)}
            aria-invalid={Boolean(envelopeErrors?.name)}
            placeholder="e.g. Normal Category"
          />
          {envelopeErrors?.name ? (
            <p className="text-xs text-destructive">{envelopeErrors.name.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`env-cond-${envelopeIndex}`}>
          Applicable Operating Conditions (Optional)
        </Label>
        <Input
          id={`env-cond-${envelopeIndex}`}
          {...register(`cgEnvelopes.${envelopeIndex}.applicableConditions`)}
          placeholder="e.g. Normal operations, documented flap configuration"
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Ordered Polygon Vertices (CG {units.arm}, Weight {units.weight})
            <FieldHelpTooltip glossaryKey="cgEnvelope" />
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => appendVertex({ cg: 0, weight: 0 })}
            className="min-h-11 sm:min-h-8"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Add Vertex
          </Button>
        </div>

        {envelopeErrors?.vertices?.message ? (
          <p role="alert" className="text-xs text-destructive">
            {envelopeErrors.vertices.message}
          </p>
        ) : null}
        {envelopeErrors?.vertices?.root?.message ? (
          <p role="alert" className="text-xs text-destructive">
            {envelopeErrors.vertices.root.message}
          </p>
        ) : null}

        <div className="space-y-2">
          {vertexFields.map((vertexField, vertexIndex) => {
            const vertexError = envelopeErrors?.vertices?.[vertexIndex];
            return (
              <div
                key={vertexField.id}
                className="grid grid-cols-1 gap-2 rounded-md border border-border/80 bg-card p-2.5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              >
                <div className="space-y-1">
                  <Label
                    htmlFor={`env-${envelopeIndex}-v-${vertexIndex}-cg`}
                    className="text-xs"
                  >
                    Vertex {vertexIndex + 1} CG ({units.arm})
                  </Label>
                  <Controller
                    control={control}
                    name={`cgEnvelopes.${envelopeIndex}.vertices.${vertexIndex}.cg`}
                    render={({ field }) => (
                      <DecimalInput
                        id={`env-${envelopeIndex}-v-${vertexIndex}-cg`}
                        value={field.value}
                        onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                        onBlur={field.onBlur}
                        aria-invalid={Boolean(vertexError?.cg)}
                      />
                    )}
                  />
                  {vertexError?.cg ? (
                    <p className="text-xs text-destructive">{vertexError.cg.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor={`env-${envelopeIndex}-v-${vertexIndex}-wt`}
                    className="text-xs"
                  >
                    Vertex {vertexIndex + 1} Weight ({units.weight})
                  </Label>
                  <Controller
                    control={control}
                    name={`cgEnvelopes.${envelopeIndex}.vertices.${vertexIndex}.weight`}
                    render={({ field }) => (
                      <DecimalInput
                        id={`env-${envelopeIndex}-v-${vertexIndex}-wt`}
                        value={field.value}
                        onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                        onBlur={field.onBlur}
                        aria-invalid={Boolean(vertexError?.weight)}
                      />
                    )}
                  />
                  {vertexError?.weight ? (
                    <p className="text-xs text-destructive">
                      {vertexError.weight.message}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeVertex(vertexIndex)}
                  disabled={vertexFields.length <= 3}
                  aria-label={`Remove vertex ${vertexIndex + 1}`}
                  className="min-h-11 text-destructive hover:bg-destructive/10 sm:min-h-8"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AircraftProfileForm({
  initialProfile,
  mode,
  onSubmitProfile,
  onCancel,
}: AircraftProfileFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitted },
  } = useForm<AircraftProfile>({
    resolver: zodResolver(AircraftProfileSchema),
    defaultValues: initialProfile,
  });

  const {
    fields: stationFields,
    append: appendStation,
    remove: removeStation,
  } = useFieldArray({
    control,
    name: "stations",
  });

  const {
    fields: envelopeFields,
    append: appendEnvelope,
    remove: removeEnvelope,
  } = useFieldArray({
    control,
    name: "cgEnvelopes",
  });

  const dataClassification = useWatch({ control, name: "dataClassification" });
  const validationStatus = useWatch({ control, name: "validationStatus" });
  const emptyInputMode = useWatch({ control, name: "emptyInputMode" });
  const watchedUnits = useWatch({ control, name: "units" }) ?? IMPERIAL_UNITS;
  const watchedWeightLimits = useWatch({ control, name: "weightLimits" });
  const watchedStations = useWatch({ control, name: "stations" });
  const watchedEnvelopes = useWatch({ control, name: "cgEnvelopes" });

  const hasOperatingLimits = React.useMemo(() => {
    const limits = watchedWeightLimits ?? {};
    const stations = watchedStations ?? [];
    const envelopes = watchedEnvelopes ?? [];
    return (
      envelopes.length > 0 ||
      limits.maxRampWeight !== undefined ||
      limits.maxTakeoffWeight !== undefined ||
      limits.maxLandingWeight !== undefined ||
      limits.maxZeroFuelWeight !== undefined ||
      stations.some((s) => s?.maxWeight !== undefined)
    );
  }, [watchedWeightLimits, watchedStations, watchedEnvelopes]);

  const requiresSourceReference =
    dataClassification === "user_documented" &&
    (validationStatus === "source_referenced" || hasOperatingLimits);

  React.useEffect(() => {
    if (
      dataClassification === "user_documented" &&
      hasOperatingLimits &&
      validationStatus !== "source_referenced"
    ) {
      setValue("validationStatus", "source_referenced", { shouldValidate: true });
    }
    if (
      dataClassification === "user_documented" &&
      requiresSourceReference &&
      !getValues("sourceReference")
    ) {
      setValue("sourceReference", {
        documentTitle: "",
        issuingAuthority: "",
        revisionOrDate: "",
        pageOrSection: "",
        aircraftModelVariant: "",
        applicabilityNotes: "",
      });
    }
    if (dataClassification === "user_documented" && !requiresSourceReference) {
      setValue("sourceReference", undefined, { shouldValidate: true });
    }
  }, [
    dataClassification,
    hasOperatingLimits,
    requiresSourceReference,
    validationStatus,
    setValue,
    getValues,
  ]);

  const handleClassificationChange = (next: "demonstration" | "user_documented") => {
    setValue("dataClassification", next, { shouldValidate: true });
    if (next === "demonstration") {
      setValue("validationStatus", "demo_synthetic", { shouldValidate: true });
      setValue(
        "demoNotice",
        getValues("demoNotice") ||
          "FICTIONAL DEMONSTRATION DATA — NOT FOR FLIGHT. Synthetic parameters created for educational simulation only.",
        { shouldValidate: true }
      );
      setValue("sourceReference", undefined, { shouldValidate: true });
    } else {
      setValue("validationStatus", "source_referenced", { shouldValidate: true });
      setValue("demoNotice", undefined, { shouldValidate: true });
      if (!getValues("sourceReference")) {
        setValue(
          "sourceReference",
          {
            documentTitle: "",
            issuingAuthority: "",
            revisionOrDate: "",
            pageOrSection: "",
            aircraftModelVariant: "",
            applicabilityNotes: "",
          },
          { shouldValidate: true }
        );
      }
    }
  };

  const handleValidationStatusChange = (
    next: "source_referenced" | "incomplete_source_data"
  ) => {
    setValue("validationStatus", next, { shouldValidate: true });
    if (next === "incomplete_source_data" && !hasOperatingLimits) {
      setValue("sourceReference", undefined, { shouldValidate: true });
    } else if (!getValues("sourceReference")) {
      setValue(
        "sourceReference",
        {
          documentTitle: "",
          issuingAuthority: "",
          revisionOrDate: "",
          pageOrSection: "",
          aircraftModelVariant: "",
          applicabilityNotes: "",
        },
        { shouldValidate: true }
      );
    }
  };

  const handleEmptyModeChange = (nextMode: "arm" | "moment") => {
    setValue("emptyInputMode", nextMode, { shouldValidate: true });
    if (nextMode === "arm") {
      setValue("emptyMoment", undefined, { shouldValidate: true });
    } else {
      setValue("emptyArm", undefined, { shouldValidate: true });
    }
  };

  const submitForm = handleSubmit((data) => {
    const cleaned: AircraftProfile = {
      ...data,
      sourceReference:
        data.dataClassification === "user_documented" &&
        (data.validationStatus === "source_referenced" || hasOperatingLimits)
          ? data.sourceReference
          : undefined,
    };
    onSubmitProfile(cleaned);
  });

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={submitForm} noValidate className="space-y-6">
      {isSubmitted && errorCount > 0 ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" className="size-4" />
          <AlertTitle>Please review highlighted configuration fields</AlertTitle>
          <AlertDescription>
            {errors.sourceReference?.message ??
              "One or more profile, station, weight-limit, or source-reference fields require valid input before saving."}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* 1. Identity & Classification */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-lg font-semibold">
            {mode === "create" ? "Create Aircraft Profile" : "Edit Aircraft Profile"}
          </CardTitle>
          <CardDescription>
            Separate synthetic demonstration aircraft from real aircraft operating data
            documented from an official POH/AFM.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Aircraft Name</Label>
              <Input
                id="profile-name"
                {...register("name")}
                aria-invalid={Boolean(errors.name)}
                placeholder="e.g. AeroTrainer AT-400 (Demo)"
              />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-variant">Variant / Model</Label>
              <Input
                id="profile-variant"
                {...register("variantOrModel")}
                aria-invalid={Boolean(errors.variantOrModel)}
                placeholder="e.g. Model T-100 / Synthetic Sim"
              />
              {errors.variantOrModel ? (
                <p className="text-xs text-destructive">
                  {errors.variantOrModel.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-category">Aircraft Category</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="profile-category" className="w-full">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(AIRCRAFT_CATEGORY_LABELS).map(
                        ([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-revision">Data Revision Label</Label>
              <Input
                id="profile-revision"
                {...register("dataRevision")}
                aria-invalid={Boolean(errors.dataRevision)}
                placeholder="e.g. Demo v1.0 or POH Rev 4"
              />
              {errors.dataRevision ? (
                <p className="text-xs text-destructive">
                  {errors.dataRevision.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-classification">Data Classification</Label>
              <Select
                value={dataClassification}
                onValueChange={(value) =>
                  handleClassificationChange(
                    value as "demonstration" | "user_documented"
                  )
                }
              >
                <SelectTrigger id="profile-classification" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user_documented">
                    User-Documented Aircraft (Requires POH/AFM Source)
                  </SelectItem>
                  <SelectItem value="demonstration">
                    Fictional Demonstration Data (Synthetic Only)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dataClassification === "user_documented" ? (
              <div className="space-y-1.5">
                <Label htmlFor="profile-validation-status">
                  Source Validation Status
                </Label>
                <Select
                  value={hasOperatingLimits ? "source_referenced" : validationStatus}
                  onValueChange={(value) =>
                    handleValidationStatusChange(
                      value as "source_referenced" | "incomplete_source_data"
                    )
                  }
                  disabled={hasOperatingLimits}
                >
                  <SelectTrigger id="profile-validation-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="source_referenced">
                      Source-Referenced (POH/AFM Metadata Provided)
                    </SelectItem>
                    <SelectItem value="incomplete_source_data">
                      Incomplete Source Data (No Limits/Envelope)
                    </SelectItem>
                  </SelectContent>
                </Select>
                {hasOperatingLimits ? (
                  <p className="text-xs text-muted-foreground">
                    Locked to Source-Referenced because weight limits or CG envelopes
                    are configured.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex items-end">
                <div className="w-full rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs text-cyan-950">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <FlaskConical aria-hidden="true" className="size-3.5" />
                    Demonstration Synthetic Mode
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="profile-units">Profile Native Unit System</Label>
                <FieldHelpTooltip glossaryKey="unitSystem" />
              </div>
              <Select
                value={watchedUnits.system}
                onValueChange={(value) => {
                  setValue(
                    "units",
                    value === "metric" ? METRIC_UNITS : IMPERIAL_UNITS,
                    { shouldValidate: true }
                  );
                }}
              >
                <SelectTrigger id="profile-units" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imperial">Imperial (lb · in · lb-in)</SelectItem>
                  <SelectItem value="metric">Metric SI (kg · mm · kg-mm)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="profile-datum">
                  Datum Description ({watchedUnits.arm})
                </Label>
                <FieldHelpTooltip glossaryKey="datum" />
              </div>
              <Input
                id="profile-datum"
                {...register("datumDescription")}
                aria-invalid={Boolean(errors.datumDescription)}
                placeholder={`e.g. 0.0 ${watchedUnits.arm} at firewall (negative = forward, positive = aft)`}
              />
              {errors.datumDescription ? (
                <p className="text-xs text-destructive">
                  {errors.datumDescription.message}
                </p>
              ) : null}
            </div>
          </div>

          {dataClassification === "demonstration" ? (
            <div className="space-y-1.5">
              <Label htmlFor="profile-demo-notice">Fictional Demo Notice</Label>
              <Textarea
                id="profile-demo-notice"
                rows={2}
                {...register("demoNotice")}
                aria-invalid={Boolean(errors.demoNotice)}
              />
              {errors.demoNotice ? (
                <p className="text-xs text-destructive">{errors.demoNotice.message}</p>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 2. Source Traceability (when user_documented + limits/source_referenced) */}
      {requiresSourceReference ? (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="border-b border-border/60">
            <CardTitle className="text-base font-semibold">
              Approved Documentation Source Reference
            </CardTitle>
            <CardDescription>
              Required whenever aircraft-specific operating limits or CG envelopes are
              configured. AeroBalance does not verify or certify source accuracy.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="src-doc-title">Document Title</Label>
              <Input
                id="src-doc-title"
                {...register("sourceReference.documentTitle")}
                aria-invalid={Boolean(errors.sourceReference?.documentTitle)}
                placeholder="e.g. Pilot's Operating Handbook & FAA AFM"
              />
              {errors.sourceReference?.documentTitle ? (
                <p className="text-xs text-destructive">
                  {errors.sourceReference.documentTitle.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="src-authority">Issuing Authority / Manufacturer</Label>
              <Input
                id="src-authority"
                {...register("sourceReference.issuingAuthority")}
                aria-invalid={Boolean(errors.sourceReference?.issuingAuthority)}
                placeholder="e.g. Manufacturer / Aviation Authority"
              />
              {errors.sourceReference?.issuingAuthority ? (
                <p className="text-xs text-destructive">
                  {errors.sourceReference.issuingAuthority.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="src-rev">Revision or Publication Date</Label>
                <FieldHelpTooltip glossaryKey="sourceReference" />
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
                <Input
                  id="src-rev"
                  {...register("sourceReference.revisionOrDate")}
                  aria-invalid={Boolean(errors.sourceReference?.revisionOrDate)}
                  placeholder="e.g. Rev 3 (2024-05-01)"
                />
                <Controller
                  control={control}
                  name="sourceReference.revisionOrDate"
                  render={({ field }) => (
                    <DatePicker
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Pick date"
                      aria-label="Pick source revision or publication date"
                    />
                  )}
                />
              </div>
              {errors.sourceReference?.revisionOrDate ? (
                <p className="text-xs text-destructive">
                  {errors.sourceReference.revisionOrDate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="src-page">Page or Section</Label>
              <Input
                id="src-page"
                {...register("sourceReference.pageOrSection")}
                aria-invalid={Boolean(errors.sourceReference?.pageOrSection)}
                placeholder="e.g. Section 6 W&B, pp. 6-1 to 6-8"
              />
              {errors.sourceReference?.pageOrSection ? (
                <p className="text-xs text-destructive">
                  {errors.sourceReference.pageOrSection.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="src-variant">Applicable Model / S/N / Registration</Label>
              <Input
                id="src-variant"
                {...register("sourceReference.aircraftModelVariant")}
                aria-invalid={Boolean(errors.sourceReference?.aircraftModelVariant)}
                placeholder="e.g. Model X-1, Serial Numbers 001–250"
              />
              {errors.sourceReference?.aircraftModelVariant ? (
                <p className="text-xs text-destructive">
                  {errors.sourceReference.aircraftModelVariant.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="src-notes">Applicability Notes (Optional)</Label>
              <Textarea
                id="src-notes"
                rows={2}
                {...register("sourceReference.applicabilityNotes")}
                placeholder="Equipment list caveats, STCs, or classroom disclaimers."
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 3. Empty Weight & Weight Limits */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <CardTitle className="text-base font-semibold">
            Empty Weight Baseline &amp; Maximum Weight Limits (lb / in)
          </CardTitle>
          <CardDescription>
            Choose whether Empty Arm or Empty Moment is your authoritative baseline
            input; the calculation engine derives the paired value automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="empty-weight">
                  Basic Empty Weight ({watchedUnits.weight})
                </Label>
                <FieldHelpTooltip glossaryKey="emptyWeight" />
              </div>
              <Controller
                control={control}
                name="emptyWeight"
                render={({ field }) => (
                  <DecimalInput
                    id="empty-weight"
                    value={field.value}
                    onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.emptyWeight)}
                  />
                )}
              />
              {errors.emptyWeight ? (
                <p className="text-xs text-destructive">{errors.emptyWeight.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="empty-input-mode">Authoritative Baseline Input</Label>
              <Select
                value={emptyInputMode}
                onValueChange={(v) => handleEmptyModeChange(v as "arm" | "moment")}
              >
                <SelectTrigger id="empty-input-mode" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="arm">Empty Arm ({watchedUnits.arm})</SelectItem>
                  <SelectItem value="moment">
                    Empty Moment ({watchedUnits.moment})
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {emptyInputMode === "arm" ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <Label htmlFor="empty-arm">Empty Arm ({watchedUnits.arm})</Label>
                  <FieldHelpTooltip glossaryKey="emptyArm" />
                </div>
                <Controller
                  control={control}
                  name="emptyArm"
                  render={({ field }) => (
                    <DecimalInput
                      id="empty-arm"
                      value={field.value}
                      onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                      onBlur={field.onBlur}
                      aria-invalid={Boolean(errors.emptyArm)}
                    />
                  )}
                />
                {errors.emptyArm ? (
                  <p className="text-xs text-destructive">{errors.emptyArm.message}</p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <Label htmlFor="empty-moment">
                    Empty Moment ({watchedUnits.moment})
                  </Label>
                  <FieldHelpTooltip glossaryKey="emptyMoment" />
                </div>
                <Controller
                  control={control}
                  name="emptyMoment"
                  render={({ field }) => (
                    <DecimalInput
                      id="empty-moment"
                      value={field.value}
                      onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                      onBlur={field.onBlur}
                      aria-invalid={Boolean(errors.emptyMoment)}
                    />
                  )}
                />
                {errors.emptyMoment ? (
                  <p className="text-xs text-destructive">
                    {errors.emptyMoment.message}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className="grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="limit-ramp">
                  Max Ramp Weight ({watchedUnits.weight})
                </Label>
                <FieldHelpTooltip glossaryKey="maxRampWeight" />
              </div>
              <Controller
                control={control}
                name="weightLimits.maxRampWeight"
                render={({ field }) => (
                  <DecimalInput
                    id="limit-ramp"
                    allowEmpty
                    placeholder="Optional"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.weightLimits?.maxRampWeight)}
                  />
                )}
              />
              {errors.weightLimits?.maxRampWeight ? (
                <p className="text-xs text-destructive">
                  {errors.weightLimits.maxRampWeight.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="limit-to">
                  Max Takeoff Weight ({watchedUnits.weight})
                </Label>
                <FieldHelpTooltip glossaryKey="maxTakeoffWeight" />
              </div>
              <Controller
                control={control}
                name="weightLimits.maxTakeoffWeight"
                render={({ field }) => (
                  <DecimalInput
                    id="limit-to"
                    allowEmpty
                    placeholder="Optional"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.weightLimits?.maxTakeoffWeight)}
                  />
                )}
              />
              {errors.weightLimits?.maxTakeoffWeight ? (
                <p className="text-xs text-destructive">
                  {errors.weightLimits.maxTakeoffWeight.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="limit-ldg">
                  Max Landing Weight ({watchedUnits.weight})
                </Label>
                <FieldHelpTooltip glossaryKey="maxLandingWeight" />
              </div>
              <Controller
                control={control}
                name="weightLimits.maxLandingWeight"
                render={({ field }) => (
                  <DecimalInput
                    id="limit-ldg"
                    allowEmpty
                    placeholder="Optional"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.weightLimits?.maxLandingWeight)}
                  />
                )}
              />
              {errors.weightLimits?.maxLandingWeight ? (
                <p className="text-xs text-destructive">
                  {errors.weightLimits.maxLandingWeight.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                <Label htmlFor="limit-zfw">
                  Max Zero-Fuel Weight ({watchedUnits.weight})
                </Label>
                <FieldHelpTooltip glossaryKey="maxZeroFuelWeight" />
              </div>
              <Controller
                control={control}
                name="weightLimits.maxZeroFuelWeight"
                render={({ field }) => (
                  <DecimalInput
                    id="limit-zfw"
                    allowEmpty
                    placeholder="Optional"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.weightLimits?.maxZeroFuelWeight)}
                  />
                )}
              />
              {errors.weightLimits?.maxZeroFuelWeight ? (
                <p className="text-xs text-destructive">
                  {errors.weightLimits.maxZeroFuelWeight.message}
                </p>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Loading Stations */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                Loading Stations ({stationFields.length})
              </CardTitle>
              <CardDescription>
                Configure seats, baggage, cargo, and fuel positions with signed arms
                relative to the datum.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendStation({
                  id: `station-${stationFields.length + 1}`,
                  name: "",
                  category: "cargo",
                  arm: 0,
                })
              }
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add Station
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          {errors.stations?.message ? (
            <p role="alert" className="text-xs text-destructive">
              {errors.stations.message}
            </p>
          ) : null}
          {stationFields.map((stationField, index) => {
            const stErr = errors.stations?.[index];
            return (
              <div
                key={stationField.id}
                className="space-y-3 rounded-lg border border-border bg-muted/20 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    Station #{index + 1}
                  </h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeStation(index)}
                    disabled={stationFields.length <= 1}
                    className="min-h-11 text-destructive hover:bg-destructive/10 sm:min-h-8"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Remove
                  </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="space-y-1">
                    <Label htmlFor={`st-id-${index}`}>Station ID</Label>
                    <Input
                      id={`st-id-${index}`}
                      {...register(`stations.${index}.id`)}
                      aria-invalid={Boolean(stErr?.id)}
                    />
                    {stErr?.id ? (
                      <p className="text-xs text-destructive">{stErr.id.message}</p>
                    ) : null}
                  </div>

                  <div className="space-y-1 lg:col-span-2">
                    <Label htmlFor={`st-name-${index}`}>Station Name</Label>
                    <Input
                      id={`st-name-${index}`}
                      {...register(`stations.${index}.name`)}
                      aria-invalid={Boolean(stErr?.name)}
                      placeholder="e.g. Pilot & Front Passenger"
                    />
                    {stErr?.name ? (
                      <p className="text-xs text-destructive">{stErr.name.message}</p>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`st-cat-${index}`}>Category</Label>
                    <Controller
                      control={control}
                      name={`stations.${index}.category`}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id={`st-cat-${index}`} className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(STATION_CATEGORY_LABELS).map(
                              ([value, label]) => (
                                <SelectItem key={value} value={value}>
                                  {label}
                                </SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label htmlFor={`st-arm-${index}`}>
                        Arm ({watchedUnits.arm})
                      </Label>
                      <FieldHelpTooltip glossaryKey="arm" />
                    </div>
                    <Controller
                      control={control}
                      name={`stations.${index}.arm`}
                      render={({ field }) => (
                        <DecimalInput
                          id={`st-arm-${index}`}
                          value={field.value}
                          onValueChange={(val) => field.onChange(val ?? Number.NaN)}
                          onBlur={field.onBlur}
                          aria-invalid={Boolean(stErr?.arm)}
                        />
                      )}
                    />
                    {stErr?.arm ? (
                      <p className="text-xs text-destructive">{stErr.arm.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Label htmlFor={`st-max-${index}`}>
                        Max Weight ({watchedUnits.weight}, Optional)
                      </Label>
                      <FieldHelpTooltip glossaryKey="stationMaxWeight" />
                    </div>
                    <Controller
                      control={control}
                      name={`stations.${index}.maxWeight`}
                      render={({ field }) => (
                        <DecimalInput
                          id={`st-max-${index}`}
                          allowEmpty
                          placeholder="Unspecified"
                          value={field.value}
                          onValueChange={field.onChange}
                          onBlur={field.onBlur}
                          aria-invalid={Boolean(stErr?.maxWeight)}
                        />
                      )}
                    />
                    {stErr?.maxWeight ? (
                      <p className="text-xs text-destructive">
                        {stErr.maxWeight.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`st-notes-${index}`}>
                      Station Notes (Optional)
                    </Label>
                    <Input
                      id={`st-notes-${index}`}
                      {...register(`stations.${index}.notes`)}
                      placeholder="Compartment restriction or educational note"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 5. Polygonal CG Envelopes */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                CG Envelope Polygons ({envelopeFields.length})
              </CardTitle>
              <CardDescription>
                Define closed polygonal boundaries with 3+ ordered (CG, Weight)
                vertices, or leave empty if envelope data is unavailable.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendEnvelope({
                  id: `envelope-${envelopeFields.length + 1}`,
                  name: "Normal Category",
                  applicableConditions: "",
                  vertices: [
                    { cg: 0, weight: 0 },
                    { cg: 0, weight: 1 },
                    { cg: 1, weight: 1 },
                  ],
                })
              }
              className="min-h-11 sm:min-h-9"
            >
              <Plus aria-hidden="true" className="size-4" />
              Add Envelope Polygon
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          {envelopeFields.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              No CG envelopes configured. Evaluation screens will safely report CG
              envelope status as <strong>Unavailable</strong>.
            </p>
          ) : (
            envelopeFields.map((envField, index) => (
              <EnvelopeCardEditor
                key={envField.id}
                envelopeIndex={index}
                control={control}
                register={register}
                errors={errors}
                units={watchedUnits}
                onRemoveEnvelope={() => removeEnvelope(index)}
              />
            ))
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="min-h-11 sm:min-h-9"
        >
          <X aria-hidden="true" className="size-4" />
          Cancel
        </Button>
        <Button type="submit" className="min-h-11 sm:min-h-9">
          <Save aria-hidden="true" className="size-4" />
          {mode === "create" ? "Save New Profile" : "Save Profile Changes"}
        </Button>
      </div>
    </form>
  );
}
