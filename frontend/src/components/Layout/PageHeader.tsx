import { Card, Title, Text, Box, Stack } from '@mantine/core';
import { useState } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <Card
      withBorder
      radius="md"
      p="md"
      style={{
        background: 'linear-gradient(135deg, #1b365d 0%, #2a4a7a 100%)',
        position: 'relative',
        overflow: 'hidden'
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
              fontSize: '1.8rem',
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
}