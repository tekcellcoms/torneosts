import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCCpyPWjqYtBVhJSVucCCAVDi4h9ssM_SA",
  authDomain: "torneosts-d8a97.firebaseapp.com",
  projectId: "torneosts-d8a97",
  storageBucket: "torneosts-d8a97.firebasestorage.app",
  messagingSenderId: "599098571376",
  appId: "1:599098571376:web:59a79c33a5929e2d1812b5"
};

export const CLOUDINARY_CONFIG = {
  cloudName: "fjkncgic",
  uploadPreset: "torneosts_unsigned"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const initAnonAuth = async () => {
  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
  } catch (error) {
    console.warn("Modo local activo:", error.message);
  }
};

const compressImageToWebP = (file, maxWidth = 800, quality = 0.82) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Error al comprimir"))),
          "image/webp",
          quality
        );
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

export const uploadMediaToCloudinary = async (file, folder = "torneosts/general", tipo = "logo") => {
  const maxWidths = { logo: 320, escudo: 320, carne: 400, banner: 1200, popup: 900 };
  const compressedBlob = await compressImageToWebP(file, maxWidths[tipo] || 800, 0.82);
  const formData = new FormData();
  formData.append("file", compressedBlob, "media.webp");
  formData.append("upload_preset", CLOUDINARY_CONFIG.uploadPreset);
  formData.append("folder", folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
    { method: "POST", body: formData }
  );
  if (!response.ok) throw new Error("Error subiendo imagen a Cloudinary");
  const data = await response.json();
  return data.secure_url;
};
