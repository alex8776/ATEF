"""
creer_admin.py — Crée (ou réinitialise) un compte admin

Utilisation (depuis le dossier atef-api, l'environnement virtuel activé) :
    python -m scripts.creer_admin
Le script demande l'email et le mot de passe (le mot de passe ne s'affiche pas).
Si l'email existe déjà, son mot de passe est remplacé.
"""

import getpass

from sqlalchemy import select

from app.database import Base, SessionLocale, moteur
from app.models import Admin
from app.securite import hacher_mot_de_passe


def main():
    Base.metadata.create_all(moteur)

    email = input("Email de l'admin : ").strip().lower()
    if "@" not in email:
        print("❌ Email invalide")
        return

    mot_de_passe = getpass.getpass("Mot de passe (8 caractères minimum) : ")
    if len(mot_de_passe) < 8:
        print("❌ Mot de passe trop court")
        return
    if getpass.getpass("Confirme le mot de passe : ") != mot_de_passe:
        print("❌ Les deux mots de passe ne correspondent pas")
        return

    with SessionLocale() as session:
        admin = session.scalar(select(Admin).where(Admin.email == email))
        if admin is None:
            session.add(Admin(email=email, mot_de_passe_hash=hacher_mot_de_passe(mot_de_passe)))
            message = f"✅ Admin créé : {email}"
        else:
            admin.mot_de_passe_hash = hacher_mot_de_passe(mot_de_passe)
            message = f"✅ Mot de passe mis à jour pour : {email}"
        session.commit()
    print(message)


if __name__ == "__main__":
    main()
