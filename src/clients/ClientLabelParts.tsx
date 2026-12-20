/**
 * FORESTAR-249 — les morceaux de `@forestar-be/core` (« N° client 1234 · Code Dolibarr … »,
 * contacts), la valeur que la recherche a trouvée exactement en gras, sans pastille.
 */
import React from 'react';
import type { ClientLabelPart } from '@forestar-be/core';

const ClientLabelParts = ({ parts }: { parts: ClientLabelPart[] }) => (
  <>
    {parts.map((part, index) => (
      <React.Fragment key={`${part.label ?? ''}${part.value}`}>
        {index > 0 && ' · '}
        {part.label && `${part.label} `}
        {part.strong ? (
          <strong style={{ fontWeight: 700, color: 'inherit' }}>
            {part.value}
          </strong>
        ) : (
          part.value
        )}
      </React.Fragment>
    ))}
  </>
);

export default ClientLabelParts;
