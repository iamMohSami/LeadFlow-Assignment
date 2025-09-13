import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { z } from "zod";
import { useState } from "react";

const formSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(80, "Full name must be at most 80 characters"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().regex(/^[0-9]{10,15}$/, "Phone number must be 10-15 digits"),
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']),
  bhk: z.enum(['1', '2', '3', '4', 'Studio']).optional(),
  purpose: z.enum(['Buy', 'Rent']),
  budgetMin: z.coerce.number().min(0, "Budget min must be non-negative").optional(),
  budgetMax: z.coerce.number().min(0, "Budget max must be non-negative").optional(),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']),
  source: z.enum(['Website', 'Referral', 'Walk-in', 'Call', 'Other']),
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']).default('New'),
  notes: z.string().max(1000, "Notes must be at most 1000 characters").optional().or(z.literal("")),
}).refine((data) => {
  // BHK required for Apartment and Villa
  if ((data.propertyType === 'Apartment' || data.propertyType === 'Villa') && !data.bhk) {
    return false;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas",
  path: ["bhk"],
}).refine((data) => {
  // Budget max must be >= budget min when both are provided
  if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
    return false;
  }
  return true;
}, {
  message: "Budget max must be greater than or equal to budget min",
  path: ["budgetMax"],
});

type FormData = z.infer<typeof formSchema>;

interface BuyerFormProps {
  buyer?: any;
  onSubmit: (data: FormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function BuyerForm({ buyer, onSubmit, onCancel, isLoading }: BuyerFormProps) {
  const [tags, setTags] = useState<string[]>(buyer?.tags || []);
  const [tagInput, setTagInput] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: buyer?.fullName || "",
      email: buyer?.email || "",
      phone: buyer?.phone || "",
      city: buyer?.city || "",
      propertyType: buyer?.propertyType || "",
      bhk: buyer?.bhk || "",
      purpose: buyer?.purpose || "",
      budgetMin: buyer?.budgetMin || undefined,
      budgetMax: buyer?.budgetMax || undefined,
      timeline: buyer?.timeline || "",
      source: buyer?.source || "",
      status: buyer?.status || "New",
      notes: buyer?.notes || "",
    },
  });

  const propertyType = watch("propertyType");
  const budgetMin = watch("budgetMin");
  const budgetMax = watch("budgetMax");

  const handleFormSubmit = (data: FormData) => {
    // Validate budget relationship
    if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
      return;
    }

    onSubmit({
      ...data,
      tags: tags.length > 0 ? tags : undefined,
    });
  };

  const addTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <Card>
      <CardContent className="p-8">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6" data-testid="buyer-form">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Contact Information Section */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-semibold text-foreground mb-4">Contact Information</h3>
            </div>

            {/* Full Name */}
            <div className="space-y-2">
              <Label htmlFor="fullName">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="fullName"
                {...register("fullName")}
                placeholder="Enter full name"
                className={errors.fullName ? "border-destructive" : ""}
                data-testid="input-full-name"
              />
              {errors.fullName && (
                <p className="text-sm text-destructive" data-testid="error-full-name">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder="Enter email address"
                className={errors.email ? "border-destructive" : ""}
                data-testid="input-email"
              />
              {errors.email && (
                <p className="text-sm text-destructive" data-testid="error-email">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="+91 98765 43210"
                className={errors.phone ? "border-destructive" : ""}
                data-testid="input-phone"
              />
              {errors.phone && (
                <p className="text-sm text-destructive" data-testid="error-phone">
                  {errors.phone.message}
                </p>
              )}
            </div>

            {/* City */}
            <div className="space-y-2">
              <Label htmlFor="city">
                City <span className="text-destructive">*</span>
              </Label>
              <Select onValueChange={(value) => setValue("city", value as any)} defaultValue={buyer?.city}>
                <SelectTrigger className={errors.city ? "border-destructive" : ""} data-testid="select-city">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                  <SelectItem value="Mohali">Mohali</SelectItem>
                  <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                  <SelectItem value="Panchkula">Panchkula</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.city && (
                <p className="text-sm text-destructive" data-testid="error-city">
                  {errors.city.message}
                </p>
              )}
            </div>

            {/* Property Requirements Section */}
            <div className="md:col-span-2 mt-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Property Requirements</h3>
            </div>

            {/* Property Type */}
            <div className="space-y-2">
              <Label htmlFor="propertyType">
                Property Type <span className="text-destructive">*</span>
              </Label>
              <Select onValueChange={(value) => {
                setValue("propertyType", value as any);
                // Clear BHK if not apartment or villa
                if (value !== 'Apartment' && value !== 'Villa') {
                  setValue("bhk", null);
                }
              }} defaultValue={buyer?.propertyType}>
                <SelectTrigger className={errors.propertyType ? "border-destructive" : ""} data-testid="select-property-type">
                  <SelectValue placeholder="Select property type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Apartment">Apartment</SelectItem>
                  <SelectItem value="Villa">Villa</SelectItem>
                  <SelectItem value="Plot">Plot</SelectItem>
                  <SelectItem value="Office">Office</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                </SelectContent>
              </Select>
              {errors.propertyType && (
                <p className="text-sm text-destructive" data-testid="error-property-type">
                  {errors.propertyType.message}
                </p>
              )}
            </div>

            {/* BHK (conditional) */}
            {(propertyType === 'Apartment' || propertyType === 'Villa') && (
              <div className="space-y-2">
                <Label htmlFor="bhk">
                  BHK <span className="text-destructive">*</span>
                </Label>
                <Select onValueChange={(value) => setValue("bhk", value as any)} defaultValue={buyer?.bhk}>
                  <SelectTrigger className={errors.bhk ? "border-destructive" : ""} data-testid="select-bhk">
                    <SelectValue placeholder="Select BHK" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Studio">Studio</SelectItem>
                    <SelectItem value="1">1 BHK</SelectItem>
                    <SelectItem value="2">2 BHK</SelectItem>
                    <SelectItem value="3">3 BHK</SelectItem>
                    <SelectItem value="4">4 BHK</SelectItem>
                  </SelectContent>
                </Select>
                {errors.bhk && (
                  <p className="text-sm text-destructive" data-testid="error-bhk">
                    {errors.bhk.message}
                  </p>
                )}
              </div>
            )}

            {/* Purpose */}
            <div className="space-y-2">
              <Label htmlFor="purpose">
                Purpose <span className="text-destructive">*</span>
              </Label>
              <Select onValueChange={(value) => setValue("purpose", value as any)} defaultValue={buyer?.purpose}>
                <SelectTrigger className={errors.purpose ? "border-destructive" : ""} data-testid="select-purpose">
                  <SelectValue placeholder="Select purpose" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Buy">Buy</SelectItem>
                  <SelectItem value="Rent">Rent</SelectItem>
                </SelectContent>
              </Select>
              {errors.purpose && (
                <p className="text-sm text-destructive" data-testid="error-purpose">
                  {errors.purpose.message}
                </p>
              )}
            </div>

            {/* Timeline */}
            <div className="space-y-2">
              <Label htmlFor="timeline">
                Timeline <span className="text-destructive">*</span>
              </Label>
              <Select onValueChange={(value) => setValue("timeline", value as any)} defaultValue={buyer?.timeline}>
                <SelectTrigger className={errors.timeline ? "border-destructive" : ""} data-testid="select-timeline">
                  <SelectValue placeholder="Select timeline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-3m">0-3 months</SelectItem>
                  <SelectItem value="3-6m">3-6 months</SelectItem>
                  <SelectItem value=">6m">{">"} 6 months</SelectItem>
                  <SelectItem value="Exploring">Exploring</SelectItem>
                </SelectContent>
              </Select>
              {errors.timeline && (
                <p className="text-sm text-destructive" data-testid="error-timeline">
                  {errors.timeline.message}
                </p>
              )}
            </div>

            {/* Budget Min */}
            <div className="space-y-2">
              <Label htmlFor="budgetMin">Budget Min (₹)</Label>
              <Input
                id="budgetMin"
                type="number"
                {...register("budgetMin")}
                placeholder="2500000"
                className={errors.budgetMin ? "border-destructive" : ""}
                data-testid="input-budget-min"
              />
              {errors.budgetMin && (
                <p className="text-sm text-destructive" data-testid="error-budget-min">
                  {errors.budgetMin.message}
                </p>
              )}
            </div>

            {/* Budget Max */}
            <div className="space-y-2">
              <Label htmlFor="budgetMax">Budget Max (₹)</Label>
              <Input
                id="budgetMax"
                type="number"
                {...register("budgetMax")}
                placeholder="3500000"
                className={errors.budgetMax ? "border-destructive" : ""}
                data-testid="input-budget-max"
              />
              {errors.budgetMax && (
                <p className="text-sm text-destructive" data-testid="error-budget-max">
                  {errors.budgetMax.message}
                </p>
              )}
              {budgetMin && budgetMax && budgetMax < budgetMin && (
                <p className="text-sm text-destructive" data-testid="error-budget-validation">
                  Budget max must be greater than or equal to budget min
                </p>
              )}
            </div>

            {/* Lead Information Section */}
            <div className="md:col-span-2 mt-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Lead Information</h3>
            </div>

            {/* Source */}
            <div className="space-y-2">
              <Label htmlFor="source">
                Source <span className="text-destructive">*</span>
              </Label>
              <Select onValueChange={(value) => setValue("source", value as any)} defaultValue={buyer?.source}>
                <SelectTrigger className={errors.source ? "border-destructive" : ""} data-testid="select-source">
                  <SelectValue placeholder="Select source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Website">Website</SelectItem>
                  <SelectItem value="Referral">Referral</SelectItem>
                  <SelectItem value="Walk-in">Walk-in</SelectItem>
                  <SelectItem value="Call">Call</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {errors.source && (
                <p className="text-sm text-destructive" data-testid="error-source">
                  {errors.source.message}
                </p>
              )}
            </div>

            {/* Status (only show in edit mode) */}
            {buyer && (
              <div className="space-y-2">
                <Label htmlFor="status">
                  Status <span className="text-destructive">*</span>
                </Label>
                <Select onValueChange={(value) => setValue("status", value as any)} defaultValue={buyer?.status}>
                  <SelectTrigger className={errors.status ? "border-destructive" : ""} data-testid="select-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Qualified">Qualified</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Visited">Visited</SelectItem>
                    <SelectItem value="Negotiation">Negotiation</SelectItem>
                    <SelectItem value="Converted">Converted</SelectItem>
                    <SelectItem value="Dropped">Dropped</SelectItem>
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-sm text-destructive" data-testid="error-status">
                    {errors.status.message}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register("notes")}
              rows={4}
              placeholder="Additional notes about the lead..."
              className={errors.notes ? "border-destructive" : ""}
              data-testid="textarea-notes"
            />
            {errors.notes && (
              <p className="text-sm text-destructive" data-testid="error-notes">
                {errors.notes.message}
              </p>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2 mb-2" data-testid="tags-container">
              {tags.map((tag, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1" data-testid={`tag-${index}`}>
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="ml-1 hover:text-destructive"
                    data-testid={`remove-tag-${index}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={handleTagKeyPress}
                placeholder="Type and press Enter to add tags..."
                data-testid="input-tag"
              />
              <Button type="button" onClick={addTag} variant="outline" data-testid="button-add-tag">
                Add
              </Button>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-4 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onCancel}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              data-testid="button-submit"
            >
              {isLoading ? "Saving..." : buyer ? "Update Lead" : "Create Lead"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
