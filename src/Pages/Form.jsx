import React, { useState, useEffect } from "react";
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  FileText,
  Flag,
  Folder,
  Info,
  Link2,
  Loader2,
  MessageCircle,
  MessageSquare,
  Mic,
  Monitor,
  Send,
  Upload,
  User,
  X,
  Check,
} from "lucide-react";

const SHEET_ID = "1HFiYhUSHEIjBnx3GmZqrPeXDgScDO9EAHQ3PVFf7vVY";
const FOLDER_ID = "1inZs-u7cOXRke2QwvMTfEPnAouarLjvd";

const Form = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dropdown options from Master sheet
  const [nameOptions, setNameOptions] = useState([]);
  const [priorityOptions, setPriorityOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [assignToOptions, setAssignToOptions] = useState([]);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    nameOther: "",
    priority: "",
    priorityOther: "",
    category: "",
    categoryOther: "",
    systemName: "",
    detailDescription: "",
    remarks: "",
    file: null,
    link: "",
    assignTo: "",
    assignToOther: "",
  });

  // Show "Other" input fields
  const [showOther, setShowOther] = useState({
    name: false,
    priority: false,
    category: false,
    assignTo: false,
  });

  useEffect(() => {
    fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&sheet=Master`
      );

      const text = await response.text();
      const jsonData = JSON.parse(text.substring(47).slice(0, -2));

      const rows = jsonData.table.rows;

      const colA = rows.map((row) => row.c[0]?.v).filter(Boolean);
      const colB = rows.map((row) => row.c[1]?.v).filter(Boolean);
      const colC = rows.map((row) => row.c[2]?.v).filter(Boolean);
      const colD = rows.map((row) => row.c[3]?.v).filter(Boolean);

      setNameOptions([...colA, "Other"]);
      setPriorityOptions([...colB, "Other"]);
      setCategoryOptions([...colC, "Other"]);
      setAssignToOptions([...colD, "Other"]);

      setLoading(false);
    } catch (err) {
      setError("Failed to load form data. Please refresh the page.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = "en-US"; // or 'hi-IN' for Hindi

      recognitionInstance.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join("");
        setFormData((prev) => ({ ...prev, detailDescription: transcript }));
      };

      setRecognition(recognitionInstance);
    }
  }, []);

  const toggleRecording = () => {
    if (!recognition) {
      setError("Speech recognition not supported in this browser");
      return;
    }

    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    } else {
      recognition.start();
      setIsRecording(true);
    }
  };

  const handleDropdownChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setShowOther((prev) => ({ ...prev, [field]: value === "Other" }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Set different limits for PDF vs images
      const maxSize =
        file.type === "application/pdf" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxSize) {
        setError(
          `File size should not exceed ${
            file.type === "application/pdf" ? "5MB" : "10MB"
          }`
        );
        return;
      }

      setFormData((prev) => ({ ...prev, file }));

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const convertFileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    // Validation
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      // Validate required fields
      if (!formData.systemName || !formData.detailDescription) {
        setError("Please fill in all required fields");
        setSubmitting(false);
        return;
      }

      const timestamp = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      });

      let photoBase64 = "";
      if (formData.file) {
        photoBase64 = await convertFileToBase64(formData.file);
      }

      // Use this updated URL (your actual Apps Script URL)
      const response = await fetch(
        `https://script.google.com/macros/s/AKfycbycBsb0sYFrc3lOQyGkxCwaiDFF2Q7CBfMxppk0bIaDGCbV_37wGH18g503JDa30fB8aA/exec`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            sheetName: "Query_Form",
            data: JSON.stringify([
              timestamp,
              showOther.name ? formData.nameOther : formData.name,
              showOther.priority ? formData.priorityOther : formData.priority,
              showOther.category ? formData.categoryOther : formData.category,
              formData.systemName,
              formData.detailDescription,
              formData.remarks,
              formData.file ? photoBase64 : "",
              formData.link,
              showOther.assignTo ? formData.assignToOther : formData.assignTo,
            ]),
          }),
        }
      );

      console.log("response", response);

      // Check if response is OK
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setSuccess("Form submitted successfully!");

        // Reset form
        setFormData({
          name: "",
          nameOther: "",
          priority: "",
          priorityOther: "",
          category: "",
          categoryOther: "",
          systemName: "",
          detailDescription: "",
          remarks: "",
          file: null,
          link: "",
          assignTo: "",
          assignToOther: "",
        });

        setShowOther({
          name: false,
          priority: false,
          category: false,
          assignTo: false,
        });

        const fileInput = document.getElementById("file-input");
        if (fileInput) fileInput.value = "";
      } else {
        setMessage({
          type: "error",
          text: result.message || "Failed to submit form.",
        });
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setMessage({
        type: "error",
        text: "Failed to submit form. Please try again.",
      });
    } finally {
      setSubmitting(false);

      setFormData({
        name: "",
        nameOther: "",
        priority: "",
        priorityOther: "",
        category: "",
        categoryOther: "",
        systemName: "",
        detailDescription: "",
        remarks: "",
        file: null,
        link: "",
        assignTo: "",
        assignToOther: "",
      });

      setShowOther({
        name: false,
        priority: false,
        category: false,
        assignTo: false,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading form data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 sm:py-8 sm:px-4">
      <div className="sm:max-w-4xl sm:mx-auto w-full">
        {/* Decorative Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
        </div>

        <div className="relative">
          {/* Header Card */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-2xl mb-6 p-6 sm:p-8 text-white transform transition-all duration-300 hover:shadow-3xl">
            <p className="text-indigo-100 opacity-90">
              Please fill in all the details below. Fields marked with{" "}
              <span className="text-red-300">*</span> are required.
            </p>
          </div>

          {/* Main Form Card */}
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
            {/* Card Header Pattern */}
            <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>

            <div className="p-6 sm:p-10">
              {/* Status Messages */}
              {error && (
                <div className="mb-8 p-4 bg-gradient-to-r from-red-50 to-red-100 border-l-4 border-red-500 rounded-lg flex items-start gap-3 animate-fadeIn">
                  <div className="p-1.5 bg-red-100 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-medium text-red-800">Error</p>
                    <p className="text-red-700 text-sm mt-1">{error}</p>
                  </div>
                </div>
              )}

              {success && (
                <div className="mb-8 p-4 bg-gradient-to-r from-green-50 to-emerald-100 border-l-4 border-green-500 rounded-lg animate-fadeIn">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-green-100 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <p className="font-medium text-green-800">{success}</p>
                  </div>
                </div>
              )}

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Name Field */}
                <div className="md:col-span-2">
                  <div className="relative group">
                    <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={formData.name}
                        onChange={(e) =>
                          handleDropdownChange("name", e.target.value)
                        }
                        className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" className="text-gray-400">
                          Select Name
                        </option>
                        {nameOptions.map((option, idx) => (
                          <option key={idx} value={option} className="py-2">
                            {option}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    </div>
                    {showOther.name && (
                      <div className="mt-3 animate-slideDown">
                        <input
                          type="text"
                          value={formData.nameOther}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              nameOther: e.target.value,
                            }))
                          }
                          placeholder="Please specify your name"
                          className="w-full px-4 py-3 bg-white border-2 border-indigo-100 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300"
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Priority & Category Side by Side on Desktop */}
                <div className="space-y-6 md:space-y-0 md:col-span-2 md:grid md:grid-cols-2 md:gap-6">
                  {/* Priority */}
                  <div className="relative group">
                    <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                      Priority <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={formData.priority}
                        onChange={(e) =>
                          handleDropdownChange("priority", e.target.value)
                        }
                        className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" className="text-gray-400">
                          Select Priority
                        </option>
                        {priorityOptions.map((option, idx) => (
                          <option key={idx} value={option} className="py-2">
                            {option}
                          </option>
                        ))}
                      </select>
                      <Flag className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    </div>
                    {showOther.priority && (
                      <div className="mt-3 animate-slideDown">
                        <input
                          type="text"
                          value={formData.priorityOther}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              priorityOther: e.target.value,
                            }))
                          }
                          placeholder="Please specify priority"
                          className="w-full px-4 py-3 bg-white border-2 border-indigo-100 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300"
                          required
                        />
                      </div>
                    )}
                  </div>

                  {/* Category */}
                  <div className="relative group">
                    <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={formData.category}
                        onChange={(e) =>
                          handleDropdownChange("category", e.target.value)
                        }
                        className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" className="text-gray-400">
                          Select Category
                        </option>
                        {categoryOptions.map((option, idx) => (
                          <option key={idx} value={option} className="py-2">
                            {option}
                          </option>
                        ))}
                      </select>
                      <Folder className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    </div>
                    {showOther.category && (
                      <div className="mt-3 animate-slideDown">
                        <input
                          type="text"
                          value={formData.categoryOther}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              categoryOther: e.target.value,
                            }))
                          }
                          placeholder="Please specify category"
                          className="w-full px-4 py-3 bg-white border-2 border-indigo-100 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300"
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* System Name - Full Width */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                    System Name/Heading <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <Monitor className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                      type="text"
                      value={formData.systemName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          systemName: e.target.value,
                        }))
                      }
                      placeholder="Enter system name or heading"
                      className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300"
                      required
                    />
                  </div>
                </div>

                {/* Detail Description - Full Width with Voice */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                    Detail Description About System/Issue{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <FileText className="absolute left-4 top-4 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <textarea
                      value={formData.detailDescription}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          detailDescription: e.target.value,
                        }))
                      }
                      placeholder="Enter detailed description or use voice input"
                      rows={4}
                      className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 resize-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`absolute right-4 top-4 p-2 rounded-lg transition-all duration-300 transform hover:scale-110 ${
                        isRecording
                          ? "bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg animate-pulse"
                          : "bg-gradient-to-r from-gray-100 to-gray-200 text-gray-600 hover:from-indigo-50 hover:to-purple-50 hover:text-indigo-600 hover:shadow-md"
                      }`}
                      title={
                        isRecording ? "Stop recording" : "Start voice input"
                      }
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                    {isRecording && (
                      <div className="absolute right-16 top-4 flex items-center gap-2">
                        <div className="flex space-x-1">
                          <div className="w-1 h-3 bg-red-500 rounded-full animate-wave"></div>
                          <div className="w-1 h-4 bg-red-500 rounded-full animate-wave animation-delay-100"></div>
                          <div className="w-1 h-3 bg-red-500 rounded-full animate-wave animation-delay-200"></div>
                        </div>
                        <span className="text-sm text-red-600 font-medium">
                          Recording...
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Remarks */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                    Remarks/for Refollowup
                  </label>
                  <div className="relative group">
                    <MessageCircle className="absolute left-4 top-4 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <textarea
                      value={formData.remarks}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          remarks: e.target.value,
                        }))
                      }
                      placeholder="Enter any additional remarks or follow-up notes"
                      rows={3}
                      className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 resize-none"
                    />
                  </div>
                </div>

                {/* File Upload */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                    Image/PDF if any
                  </label>
                  <div className="relative group">
                    <input
                      type="file"
                      id="file-input"
                      accept="image/*,.pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="file-input"
                      className="flex items-center justify-center gap-4 w-full px-6 py-6 border-2 border-dashed border-gray-300 rounded-2xl hover:border-indigo-400 hover:bg-indigo-50 transition-all duration-300 cursor-pointer bg-gradient-to-r from-gray-50 to-gray-100/50 group-hover:from-indigo-50/50 group-hover:to-purple-50/50"
                    >
                      <div
                        className={`p-3 rounded-xl ${
                          formData.file
                            ? "bg-green-100 text-green-600"
                            : "bg-indigo-100 text-indigo-600"
                        }`}
                      >
                        {formData.file ? (
                          <Check className="w-6 h-6" />
                        ) : (
                          <Upload className="w-6 h-6" />
                        )}
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-medium text-gray-800">
                          {formData.file
                            ? formData.file.name
                            : "Click to upload or drag & drop"}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {formData.file
                            ? "File selected"
                            : "Supports: JPG, PNG, PDF • Max 10MB"}
                        </p>
                      </div>
                      {formData.file && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData((prev) => ({ ...prev, file: null }));
                          }}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5 text-red-500" />
                        </button>
                      )}
                    </label>
                  </div>
                </div>

                {/* Link/URL & Assign To Side by Side on Desktop */}
                <div className="space-y-6 md:space-y-0 md:col-span-2 md:grid md:grid-cols-2 md:gap-6">
                  {/* Link/URL */}
                  <div className="relative group">
                    <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                      Link/URL
                    </label>
                    <div className="relative">
                      <Link2 className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                      <input
                        type="url"
                        value={formData.link}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            link: e.target.value,
                          }))
                        }
                        placeholder="https://example.com"
                        className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300"
                      />
                    </div>
                  </div>

                  {/* Assign To */}
                  <div className="relative group">
                    <label className="block text-sm font-semibold text-gray-800 mb-2 ml-1">
                      Assign To/Query For{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={formData.assignTo}
                        onChange={(e) =>
                          handleDropdownChange("assignTo", e.target.value)
                        }
                        className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white transition-all duration-300 hover:border-gray-300 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" className="text-gray-400">
                          Select Person
                        </option>
                        {assignToOptions.map((option, idx) => (
                          <option key={idx} value={option} className="py-2">
                            {option}
                          </option>
                        ))}
                      </select>
                      <User className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                    </div>
                    {showOther.assignTo && (
                      <div className="mt-3 animate-slideDown">
                        <input
                          type="text"
                          value={formData.assignToOther}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              assignToOther: e.target.value,
                            }))
                          }
                          placeholder="Please specify person's name"
                          className="w-full px-4 py-3 bg-white border-2 border-indigo-100 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300"
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button - Full Width */}
                <div className="md:col-span-2 mt-2">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5 hover:shadow-2xl active:translate-y-0 flex items-center justify-center gap-3 group"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Submitting Query...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        <span>Submit Query</span>
                      </>
                    )}
                  </button>

                  {/* Progress Bar (visible only when submitting) */}
                  {submitting && (
                    <div className="mt-4">
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-progress"></div>
                      </div>
                      <p className="text-center text-sm text-gray-600 mt-2">
                        Processing your submission...
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Form;
