from rest_framework.authentication import BaseAuthentication
from django.conf import settings
from .models import CustomUser

class InternalServiceAuthentication(BaseAuthentication):
    """
    Allows internal services (like Torongo Agent Next.js API route) to authenticate
    using a persistent service key in X-Internal-Service-Key header or Bearer token.
    """
    def authenticate(self, request):
        service_key = request.headers.get('X-Internal-Service-Key')
        auth_header = request.headers.get('Authorization', '')

        # Accept configured key or Django SECRET_KEY
        expected_keys = [
            getattr(settings, 'INTERNAL_SERVICE_KEY', 'torongo-rms-internal-service-secret-2026-key'),
            getattr(settings, 'SECRET_KEY', '')
        ]

        is_valid = False
        if service_key and service_key in expected_keys:
            is_valid = True
        elif auth_header.startswith('Bearer '):
            token_val = auth_header[7:].strip()
            if token_val in expected_keys:
                is_valid = True

        if not is_valid:
            # Fall back to JWTAuthentication
            return None

        # Return the admin user
        admin_user = (
            CustomUser.objects.filter(is_superuser=True).first()
            or CustomUser.objects.filter(role='admin').first()
            or CustomUser.objects.first()
        )

        if not admin_user:
            return None

        return (admin_user, None)

    def authenticate_header(self, request):
        return 'Bearer'
