import styled from '@emotion/styled';

export const MapWrap = styled.div<{ $height: number }>`
  height: ${({ $height }) => $height}px;
  border-radius: 14px; overflow: hidden; isolation: isolate;
  border: 1px solid #ECECE6;
  .leaflet-container { height: 100%; width: 100%; }
`;

export const NoLocation = styled.div`
  font-size: 13px; color: #9097A2; font-style: italic;
`;
