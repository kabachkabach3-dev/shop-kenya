const STORAGE_KEY = "earlEducationalCentreProfile";

const defaultProfile = {
  name: "Earl Educational Centre",
  tagline: "A welcoming place to learn, grow, and discover what you're capable of.",
  location: "",
  contactName: "Peter",
  email: "kabachkabach3@gmail.com",
  phone: "",
  latitude: null,
  longitude: null,
  heroImage: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=85",
  gallery: [
    { image: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?auto=format&fit=crop&w=900&q=85", caption: "Learning side by side" },
    { image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=700&q=85", caption: "Every voice matters" },
    { image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=700&q=85", caption: "Curiosity lives here" },
    { image: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=900&q=85", caption: "A bright place to learn" }
  ]
};

function copyDefaultProfile() {
  return { ...defaultProfile, gallery: defaultProfile.gallery.map(photo => ({ ...photo })) };
}

function loadProfile() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return copyDefaultProfile();
    const profile = JSON.parse(saved);
    if (!profile || typeof profile !== "object" || !Array.isArray(profile.gallery)) {
      throw new Error("Saved school profile is not valid.");
    }
    return { ...defaultProfile, ...profile, gallery: profile.gallery.slice(0, 8) };
  } catch (error) {
    console.error("Could not load the saved school profile.", error);
    return copyDefaultProfile();
  }
}

let profile = loadProfile();
let pendingHeroImage = profile.heroImage;
let pendingGallery = [...profile.gallery];
let pendingCoordinates = { latitude: profile.latitude, longitude: profile.longitude };
let pendingUploads = 0;
let toastTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function getMapUrl(location = profile.location, latitude = profile.latitude, longitude = profile.longitude) {
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
  }
  if (location) return `https://www.openstreetmap.org/search?query=${encodeURIComponent(location)}`;
  return "https://www.openstreetmap.org/";
}

function renderProfile() {
  const name = profile.name || defaultProfile.name;
  const contactName = profile.contactName || "School contact";
  const email = profile.email || "";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  document.title = name;
  document.querySelector("#brandName").textContent = name;
  document.querySelector("#footerName").textContent = name;
  document.querySelector("#visitSchoolName").textContent = name;
  document.querySelector("#heroTagline").textContent = profile.tagline || defaultProfile.tagline;
  document.querySelector("#heroImage").src = profile.heroImage || defaultProfile.heroImage;
  document.querySelector("#schoolLocation").textContent = profile.location || "School location to be added";
  document.querySelector("#schoolContactName").textContent = contactName;
  document.querySelector("#schoolEmail").textContent = validEmail ? email : "School email can be added by the administrator";
  document.querySelector("#schoolEmail").href = validEmail ? `mailto:${email}` : "#schoolContactName";
  document.querySelector("#schoolEmail").hidden = !validEmail;
  const phoneLink = document.querySelector("#schoolPhone");
  phoneLink.textContent = profile.phone || "";
  phoneLink.href = profile.phone ? `tel:${profile.phone.replace(/[^\d+]/g, "")}` : "";
  phoneLink.hidden = !profile.phone;
  const contactLink = document.querySelector("#contactLink");
  contactLink.href = validEmail ? `mailto:${email}` : "#schoolContactName";
  contactLink.firstChild.textContent = validEmail ? `Email ${contactName}` : `Contact ${contactName}`;
  document.querySelector("#mapLink").href = getMapUrl();
  document.querySelector("#mapLabel").textContent = profile.location || (Number.isFinite(profile.latitude) ? "School map location" : "Add your location in the admin editor");

  document.querySelector("#galleryGrid").innerHTML = profile.gallery.length ? profile.gallery.map((photo, index) => `
    <figure class="gallery-card">
      <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.caption || `${name} school photo ${index + 1}`)}" loading="lazy" />
      <figcaption>${escapeHtml(photo.caption || "Life at school")}</figcaption>
    </figure>
  `).join("") : '<p class="gallery-empty">School photos will appear here soon.</p>';
}

function fillAdminForm() {
  document.querySelector("#schoolNameInput").value = profile.name;
  document.querySelector("#taglineInput").value = profile.tagline;
  document.querySelector("#locationInput").value = profile.location;
  document.querySelector("#contactNameInput").value = profile.contactName;
  document.querySelector("#emailInput").value = profile.email;
  document.querySelector("#phoneInput").value = profile.phone;
  pendingHeroImage = profile.heroImage;
  pendingGallery = [...profile.gallery];
  pendingCoordinates = { latitude: profile.latitude, longitude: profile.longitude };
  pendingUploads = 0;
  updateUploadState();
  renderUploadPreviews();
}

function renderUploadPreviews() {
  const heroPreview = document.querySelector("#heroPreview");
  heroPreview.innerHTML = pendingHeroImage
    ? `<img src="${escapeHtml(pendingHeroImage)}" alt="Preview of the main school photo" />`
    : "";
  document.querySelector("#adminGallery").innerHTML = pendingGallery.map((photo, index) => `
    <div class="admin-gallery-item">
      <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.caption || `School photo ${index + 1}`)}" />
      <button type="button" data-remove-photo="${index}" aria-label="Remove photo ${index + 1}">×</button>
    </div>
  `).join("");
}

function updateUploadState() {
  const isUploading = pendingUploads > 0;
  document.querySelector("#uploadStatus").textContent = isUploading
    ? "Preparing your photo(s)…"
    : "Photos are ready. Save changes when you're finished.";
  document.querySelector("#heroUpload").disabled = isUploading;
  document.querySelector("#galleryUpload").disabled = isUploading;
  document.querySelector("#saveChanges").disabled = isUploading;
}

function openAdmin() {
  fillAdminForm();
  const backdrop = document.querySelector("#adminBackdrop");
  backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  document.querySelector("#adminClose").focus();
}

function closeAdmin() {
  document.querySelector("#adminBackdrop").hidden = true;
  document.body.style.overflow = "";
  document.querySelector("#adminOpen").focus();
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The selected photo could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("The selected photo could not be opened."));
      image.onload = () => {
        const maxDimension = 1400;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Photo resizing is not supported by this browser."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

document.querySelector("#currentYear").textContent = new Date().getFullYear();
renderProfile();

document.querySelector("#adminOpen").addEventListener("click", openAdmin);
document.querySelector("#adminClose").addEventListener("click", closeAdmin);
document.querySelector("#adminBackdrop").addEventListener("click", event => {
  if (event.target.id === "adminBackdrop") closeAdmin();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !document.querySelector("#adminBackdrop").hidden) closeAdmin();
});

document.querySelector("#schoolForm").addEventListener("submit", event => {
  event.preventDefault();
  if (pendingUploads > 0) {
    showToast("Wait for the selected photos to finish preparing.");
    return;
  }
  const nextProfile = {
    name: document.querySelector("#schoolNameInput").value.trim(),
    tagline: document.querySelector("#taglineInput").value.trim(),
    location: document.querySelector("#locationInput").value.trim(),
    contactName: document.querySelector("#contactNameInput").value.trim(),
    email: document.querySelector("#emailInput").value.trim(),
    phone: document.querySelector("#phoneInput").value.trim(),
    latitude: pendingCoordinates.latitude,
    longitude: pendingCoordinates.longitude,
    heroImage: pendingHeroImage,
    gallery: pendingGallery
  };
  if (!nextProfile.name) {
    showToast("Please enter your school's name.");
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
  } catch (error) {
    console.error("Could not save the school profile.", error);
    showToast("Could not save changes in this browser. Try fewer or smaller photos.");
    return;
  }
  profile = nextProfile;
  renderProfile();
  closeAdmin();
  showToast("School profile saved in this browser.");
});

document.querySelector("#heroUpload").addEventListener("change", async event => {
  const [file] = event.target.files;
  if (!file) return;
  pendingUploads += 1;
  updateUploadState();
  try {
    pendingHeroImage = await resizeImage(file);
    renderUploadPreviews();
  } catch (error) {
    console.error("Could not prepare the main school photo.", error);
    showToast(error.message);
  } finally {
    pendingUploads -= 1;
    updateUploadState();
    event.target.value = "";
  }
});

document.querySelector("#galleryUpload").addEventListener("change", async event => {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  const remainingSlots = 8 - pendingGallery.length;
  if (remainingSlots <= 0) {
    showToast("The gallery is full. Remove a photo before adding another.");
    event.target.value = "";
    return;
  }
  pendingUploads += 1;
  updateUploadState();
  try {
    const selectedFiles = files.slice(0, remainingSlots);
    const images = await Promise.all(selectedFiles.map(resizeImage));
    pendingGallery.push(...images.map((image, index) => ({
      image,
      caption: `School life ${pendingGallery.length + index + 1}`
    })));
    renderUploadPreviews();
    if (files.length > remainingSlots) showToast("The gallery holds up to 8 photos. Some selected photos were not added.");
  } catch (error) {
    console.error("Could not prepare the gallery photos.", error);
    showToast(error.message);
  } finally {
    pendingUploads -= 1;
    updateUploadState();
    event.target.value = "";
  }
});

document.querySelector("#adminGallery").addEventListener("click", event => {
  const removeButton = event.target.closest("[data-remove-photo]");
  if (!removeButton) return;
  pendingGallery.splice(Number(removeButton.dataset.removePhoto), 1);
  renderUploadPreviews();
});

document.querySelector("#locationInput").addEventListener("input", () => {
  pendingCoordinates = { latitude: null, longitude: null };
});

document.querySelector("#useLocation").addEventListener("click", () => {
  const status = document.querySelector("#locationStatus");
  if (!navigator.geolocation) {
    status.textContent = "Location is not supported by this browser.";
    return;
  }
  status.textContent = "Waiting for location permission…";
  navigator.geolocation.getCurrentPosition(
    position => {
      pendingCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      if (!document.querySelector("#locationInput").value.trim()) {
        document.querySelector("#locationInput").value =
          `${pendingCoordinates.latitude.toFixed(5)}, ${pendingCoordinates.longitude.toFixed(5)}`;
      }
      status.textContent = "Location added. Save changes to publish it.";
    },
    error => {
      const messages = {
        1: "Location permission was denied. You can enter the address instead.",
        2: "Your location is unavailable. You can enter the address instead.",
        3: "Location request timed out. Please try again."
      };
      status.textContent = messages[error.code] || "Could not get your location. Enter the address instead.";
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
  );
});

document.querySelector("#resetDemo").addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not reset the saved school profile.", error);
    showToast("Could not reset saved content in this browser.");
    return;
  }
  profile = copyDefaultProfile();
  renderProfile();
  fillAdminForm();
  showToast("Demo content restored.");
});

document.querySelector("#menuToggle").addEventListener("click", event => {
  const nav = document.querySelector(".main-nav");
  const isOpen = nav.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(isOpen));
  event.currentTarget.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  event.currentTarget.textContent = isOpen ? "×" : "☰";
});
document.querySelectorAll(".main-nav a").forEach(link => link.addEventListener("click", () => {
  document.querySelector(".main-nav").classList.remove("open");
  document.querySelector("#menuToggle").setAttribute("aria-expanded", "false");
  document.querySelector("#menuToggle").setAttribute("aria-label", "Open navigation");
  document.querySelector("#menuToggle").textContent = "☰";
}));
