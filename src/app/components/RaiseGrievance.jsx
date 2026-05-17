import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { grievanceService } from "../../services/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "./ui/select";
import { MapPin, Upload, ArrowLeft, Camera, FolderOpen, X, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

const MAX_FILES = 3;
const MAX_BYTES = 5 * 1024 * 1024; // matches multer's per-file limit on the backend

// Reverse-geocode via OpenStreetMap Nominatim. Free, no API key, rate-limited
// to ~1 req/sec which is fine for a user-click action. Their fair-use policy
// requires we identify ourselves via the User-Agent header (omitted here —
// the browser supplies its own UA).
async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Geocoding service unavailable');
  const data = await res.json();
  // Nominatim's display_name is reasonable; if we have a richer address object
  // assemble a shorter local string instead.
  const a = data.address || {};
  const parts = [
    a.house_number,
    a.road || a.pedestrian || a.path,
    a.suburb || a.neighbourhood || a.village || a.town || a.hamlet,
    a.city || a.county,
    a.state,
    a.postcode,
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : data.display_name || '';
}

export default function RaiseGrievance() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("medium");
  const [loading, setLoading] = useState(false);

  // Address + coordinates state. Address is user-editable; coordinates come
  // from the browser geolocation API and are sent to the backend as-is.
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState(null);          // [lng, lat] or null
  const [coordsAccuracy, setCoordsAccuracy] = useState(null); // meters
  const [locating, setLocating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category) {
      toast.error(t("Please select a grievance category"));
      return;
    }
    if (!address.trim()) {
      toast.error(t("Please provide an address"));
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData(e.target);
      formData.append("category", category);
      formData.append("priority", priority);
      formData.set("address", address.trim());
      if (coords) {
        formData.append("coordinates", JSON.stringify(coords));
      }
      files.forEach((file) => formData.append("media", file));

      const res = await grievanceService.create(formData);
      toast.success(t("Grievance submitted successfully!"));
      navigate(`/citizen/complaint-success/${res.data.data._id}`);
    } catch (err) {
      const errorMsg = err.response?.data?.error || t("Failed to submit grievance");
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Validate + merge incoming files into state, respecting MAX_FILES and size.
  const addFiles = (incoming) => {
    if (!incoming || incoming.length === 0) return;
    const next = [...files];
    for (const f of Array.from(incoming)) {
      if (next.length >= MAX_FILES) {
        toast.error(t("PNG, JPG, MP4 up to 10MB (Max 3 files)"));
        break;
      }
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name}: ${t("Image must be under 5 MB")}`);
        continue;
      }
      // Deduplicate by name+size (cheap, good enough for this form).
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      next.push(f);
    }
    setFiles(next);
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    // Reset the input so picking the same file twice still fires onChange.
    e.target.value = '';
  };

  const removeFile = (i) => setFiles(files.filter((_, idx) => idx !== i));

  const detectLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.error(t("Your browser does not support geolocation"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords([lng, lat]);
        setCoordsAccuracy(Math.round(pos.coords.accuracy));
        // Try to reverse-geocode into a human address. If it fails (offline,
        // rate-limited, etc.) keep the coordinates and let the user type the
        // address themselves.
        try {
          const addr = await reverseGeocode(lat, lng);
          if (addr) {
            setAddress(addr);
            toast.success(t("Location detected and address filled"));
          } else {
            toast.success(t("Location detected — please type the address"));
          }
        } catch (err) {
          toast.success(t("Location detected — please type the address"));
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED ? t("Location permission denied") :
          err.code === err.POSITION_UNAVAILABLE ? t("Location unavailable. Try again outdoors.") :
          err.code === err.TIMEOUT ? t("Timed out fetching location. Try again.") :
          t("Could not fetch location");
        toast.error(msg);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <div className="bg-[#1E7F4E] text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/citizen/dashboard" className="flex items-center gap-2 text-white hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            <span>{t("Back to Dashboard")}</span>
          </Link>
          <LanguageSwitcher className="absolute top-4 right-4 bg-white/20 text-white border-transparent hover:bg-white/30" />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <Card className="border-2 shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">{t("Raise New Grievance")}</CardTitle>
            <p className="text-gray-600">{t("Submit your complaint with complete details")}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">{t("Grievance Category *")}</Label>
                <Select required value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder={t("Select category")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="road">{t("Road & Infrastructure")}</SelectItem>
                    <SelectItem value="water">{t("Water Supply")}</SelectItem>
                    <SelectItem value="electricity">{t("Electricity")}</SelectItem>
                    <SelectItem value="sanitation">{t("Sanitation & Cleanliness")}</SelectItem>
                    <SelectItem value="drainage">{t("Drainage")}</SelectItem>
                    <SelectItem value="street-light">{t("Street Lights")}</SelectItem>
                    <SelectItem value="health">{t("Public Health")}</SelectItem>
                    <SelectItem value="other">{t("Other")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Subject */}
              <div className="space-y-2">
                <Label htmlFor="subject">{t("Subject *")}</Label>
                <Input
                  id="subject"
                  name="subject"
                  placeholder={t("Brief subject of your complaint")}
                  className="h-12 text-base"
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">{t("Detailed Description *")}</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder={t("Describe your complaint in detail...")}
                  rows={6}
                  className="text-base resize-none"
                  required
                />
                <p className="text-sm text-gray-500">{t("Minimum 50 characters")}</p>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">{t("Location *")}</Label>
                <div className="flex gap-2">
                  <Input
                    id="location"
                    name="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t("Enter location or address")}
                    className="h-12 text-base flex-1"
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={detectLocation}
                    disabled={locating}
                    className="h-12 px-4 border-[#1E7F4E] text-[#1E7F4E] hover:bg-[#e8f5e9]"
                    aria-label={t("Detect current location")}
                  >
                    {locating ? <Loader2 className="h-5 w-5 animate-spin" /> : <MapPin className="h-5 w-5" />}
                  </Button>
                </div>
                {coords && (
                  <p className="text-sm text-[#1E7F4E]">
                    📍 {t("Current Location Detected")}: {coords[1].toFixed(5)}°, {coords[0].toFixed(5)}°
                    {coordsAccuracy ? ` (±${coordsAccuracy}m)` : ''}
                  </p>
                )}
              </div>

              {/* Media — two explicit options: take a photo OR choose from device */}
              <div className="space-y-2">
                <Label>{t("Upload Photos/Videos (Optional)")}</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-1">{t("Attach evidence of the issue")}</p>
                  <p className="text-xs text-gray-500 mb-4">{t("PNG, JPG, MP4 up to 10MB (Max 3 files)")}</p>

                  {/* Hidden inputs driven by the two buttons */}
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => cameraInputRef.current?.click()}
                      disabled={files.length >= MAX_FILES}
                      className="border-[#1E7F4E] text-[#1E7F4E] hover:bg-[#e8f5e9]"
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      {t("Take Photo")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={files.length >= MAX_FILES}
                    >
                      <FolderOpen className="h-4 w-4 mr-2" />
                      {t("Choose Files")}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-400 mt-3">
                    {files.length}/{MAX_FILES} {files.length === 1 ? t('file selected') : t('files selected')}
                  </p>
                </div>

                {files.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {files.map((file, index) => (
                      <li key={index} className="flex items-center justify-between p-2 bg-emerald-50 rounded text-sm">
                        <span className="text-emerald-700 truncate flex-1">✓ {file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="ml-2 text-gray-500 hover:text-red-600"
                          aria-label={t("Remove file")}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Contact */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact-mobile">{t("Contact Mobile *")}</Label>
                  <Input
                    id="contact-mobile"
                    name="contactMobile"
                    type="tel"
                    placeholder={t("Enter mobile number")}
                    className="h-12 text-base"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-email">{t("Contact Email (Optional)")}</Label>
                  <Input
                    id="contact-email"
                    name="contactEmail"
                    type="email"
                    placeholder={t("Enter email address")}
                    className="h-12 text-base"
                  />
                </div>
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <Label htmlFor="priority">{t("Priority Level")}</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t("Low")}</SelectItem>
                    <SelectItem value="medium">{t("Medium")}</SelectItem>
                    <SelectItem value="high">{t("High")}</SelectItem>
                    <SelectItem value="urgent">{t("Urgent")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Submit */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-[#1E7F4E] hover:bg-[#145C38] text-white text-base"
                  size="lg"
                >
                  {loading ? t("Submitting...") : t("Submit Complaint")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
