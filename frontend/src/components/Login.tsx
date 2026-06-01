import React, { useState } from 'react';
import {
  Container,
  TextInput,
  Button,
  Box,
  Alert,
  Paper,
  Title,
  Text,
  Stack,
  Divider,
  Loader,
  Card,
} from '@mantine/core';
import { IconMail, IconLock, IconLogin } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';

interface LoginProps {
  onLogin: (token: string, user: any) => void;
}

// Composant PageHeader intégré
const PageHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const [imageError, setImageError] = useState(false);

  return (
    <Card
      withBorder
      radius="md"
      p="md"
      style={{
        background: 'linear-gradient(135deg, #1b365d 0%, #2a4a7a 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        style={{
          position: 'absolute',
          top: -30,
          right: -30,
          width: 120,
          height: 120,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.05)',
          pointerEvents: 'none',
        }}
      />
      <Box
        style={{
          position: 'absolute',
          bottom: -20,
          left: -20,
          width: 100,
          height: 100,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.03)',
          pointerEvents: 'none',
        }}
      />

      <Stack gap="sm" align="center" justify="center" style={{ position: 'relative', zIndex: 1 }}>
        {/* Logo avec fond blanc */}
        <Box
          style={{
            backgroundColor: 'white',
            borderRadius: 12,
            padding: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {!imageError ? (
            <img
              src="/armoirie.jpeg"
              alt="Armoiries du Burkina Faso"
              style={{
                width: 50,
                height: 50,
                objectFit: 'contain',
              }}
              onError={() => setImageError(true)}
            />
          ) : (
            <Text style={{ fontSize: 40 }}>🇧🇫</Text>
          )}
        </Box>

        <Stack gap={0} align="center">
          <Text
            c="gray.1"
            size="lg"
            fw={600}
            style={{
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              textAlign: 'center',
            }}
          >
            MINISTÈRE DE LA SÉCURITÉ
          </Text>
          <Text
            c="gray.3"
            size="xs"
            fw={500}
            style={{
              fontStyle: 'italic',
              textAlign: 'center',
            }}
          >
            CABINET
          </Text>
        </Stack>

        <Box>
          <Title
            order={2}
            c="white"
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              textShadow: '0 1px 2px rgba(0,0,0,0.2)',
              margin: 0,
              textAlign: 'center',
            }}
          >
            {title}
          </Title>
          {subtitle && (
            <Text
              c="gray.3"
              size="sm"
              mt={2}
              style={{
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              {subtitle}
            </Text>
          )}
        </Box>
      </Stack>
    </Card>
  );
};

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('http://192.168.100.140:5000/api/auth/login', {
        email,
        password,
      });
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      onLogin(response.data.token, response.data.user);
    } catch (err) {
      setError('Email ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f2b3d 0%, #1a365d 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <Container size="sm" p={0}>
        <Paper
          radius="lg"
          shadow="xl"
          style={{
            overflow: 'hidden',
            backgroundColor: 'white',
          }}
        >
          {/* Header avec logo et titre */}
          <PageHeader title="Connexion" subtitle="Accédez à votre espace de travail" />

          {/* Formulaire de connexion */}
          <Box p="xl">
            {error && (
              <Alert color="red" variant="light" mb="md" radius="md">
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextInput
                label="Adresse email"
                placeholder="admin@cabinet.fr"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
                required
                autoFocus
                leftSection={<IconMail size={16} />}
                mb="md"
                radius="md"
                size="md"
              />

              <TextInput
                label="Mot de passe"
                placeholder="••••••••"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
                required
                leftSection={<IconLock size={16} />}
                mb="xl"
                radius="md"
                size="md"
              />

              <Button
                fullWidth
                type="submit"
                loading={loading}
                loaderProps={{ type: 'dots' }}
                leftSection={!loading && <IconLogin size={18} />}
                variant="gradient"
                gradient={{ from: '#1a365d', to: '#2c5282' }}
                radius="md"
                size="md"
                style={{ height: 44 }}
              >
                {loading ? 'Connexion en cours...' : 'Se connecter'}
              </Button>
            </form>

            <Divider label="Ministère de la Sécurité" labelPosition="center" my="lg" />

            {/* Informations de démonstration discrètes */}
            <Box ta="center" style={{ opacity: 0.5, transition: 'opacity 0.2s', cursor: 'pointer' }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.5')}
            >
              <Text size="xs" c="dimmed">
                🔑 admin@cabinet.fr / admin123
              </Text>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Login;