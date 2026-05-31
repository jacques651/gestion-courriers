# 🏛️ Cabinet Ministériel - Gestion des Courriers

Application complète de gestion des courriers pour un cabinet ministériel.

## ✨ Fonctionnalités

### 👑 Directeur
- Tableau de bord avec KPI et graphiques
- Affectation des courriers aux agents
- Validation/Rejet des courriers traités
- Consultation de l'audit complet

### 📝 Secrétaire
- Saisie des courriers entrants/sortants
- Classement par dossiers
- Gestion des rendez-vous

### 👤 Agent
- Vue de ses tâches assignées
- Traitement des courriers
- Réception des instructions

### 🔔 Notifications temps réel
- Son et popup desktop
- Marquer comme lu
- Filtres par type

### 📊 Rapports
- Export Excel/CSV/Word/PDF
- Graphiques interactifs
- Statistiques par agent

## 🛠️ Technologies

### Backend
- Node.js + Express
- PostgreSQL
- Socket.IO (temps réel)
- JWT authentification

### Frontend
- React + TypeScript
- Mantine UI
- Recharts (graphiques)
- Axios

## 🚀 Installation

```bash
# Cloner le projet
git clone https://github.com/votre-compte/gestion-courriers.git

# Installer le backend
cd backend
npm install
npm run dev

# Installer le frontend
cd frontend
npm install
npm start